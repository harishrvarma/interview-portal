'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const assessmentCandidateService = require('../services/assessmentCandidate');

class AssessmentCandidateController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await assessmentCandidateService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'assessment_candidate_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Candidates fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getOptions(req, res, next) {
        try {
            const options = await assessmentCandidateService.getOptions();
            return sendResponse(res, {
                success: true,
                message: 'Options fetched successfully',
                data: options
            });
        } catch (error) {
            next(error);
        }
    }

    async getStatusOptions(req, res, next) {
        try {
            const { ids } = { ...req.query, ...req.body };
            const { AssessmentCandidateStatus, AssessmentCandidate } = require('../models');
            
            const statuses = await AssessmentCandidateStatus.findAll({
                order: [['status_id', 'ASC']],
                raw: true
            });

            let allowedStatusIds = null;

            if (ids) {
                const idList = (Array.isArray(ids) ? ids : String(ids).split(',')).map(Number).filter(Boolean);
                if (idList.length > 0) {
                    const candidates = await AssessmentCandidate.findAll({
                        where: { assessment_candidate_id: idList },
                        attributes: ['status_id'],
                        raw: true
                    });

                    for (const candidate of candidates) {
                        const currentStatusId = candidate.status_id;
                        const statusRecord = statuses.find(s => s.status_id === currentStatusId);
                        const nextIds = statusRecord && Array.isArray(statusRecord.next_status_ids)
                            ? statusRecord.next_status_ids.map(Number)
                            : [];

                        // Allow current status to remain enabled
                        const candidateAllowed = new Set([...nextIds, currentStatusId]);

                        if (allowedStatusIds === null) {
                            allowedStatusIds = candidateAllowed;
                        } else {
                            allowedStatusIds = new Set([...allowedStatusIds].filter(x => candidateAllowed.has(x)));
                        }
                    }
                }
            }

            const data = statuses.map(s => ({
                value: String(s.status_id),
                label: s.display_label,
                next_status_ids: Array.isArray(s.next_status_ids) ? s.next_status_ids.map(Number) : [],
                disabled: allowedStatusIds !== null ? !allowedStatusIds.has(s.status_id) : false
            }));

            return sendResponse(res, {
                success: true,
                message: 'Status options fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const data = await assessmentCandidateService.getById(id);
            if (!data) throw new ValidationError('Candidate not found.');
            return sendResponse(res, {
                success: true,
                message: 'Candidate fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }



    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await assessmentCandidateService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Candidate deleted successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async updateStatus(req, res, next) {
        try {
            const { ids } = req.body;
            let status = req.body.status;
            if (status === undefined || status === null) {
                status = req.body.payload?.status;
            }
            if (!ids || !Array.isArray(ids)) throw new ValidationError('ids array is required.');
            if (status === undefined || status === null) throw new ValidationError('status is required.');
            
            const result = await assessmentCandidateService.updateStatus(ids, parseInt(status));
            
            if (result.updated_count === 0 && result.skipped_count > 0) {
                throw new ValidationError('None of the selected candidate(s) could be updated because their status is DRAFT.');
            }

            let message = 'Candidate statuses updated successfully.';
            if (result.skipped_count > 0) {
                message = `Updated ${result.updated_count} candidate(s). ${result.skipped_count} candidate(s) could not be updated because their status is DRAFT.`;
            } else {
                message = `Successfully updated ${result.updated_count} candidate(s) status.`;
            }

            return sendResponse(res, {
                success: true,
                message,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async getCandidatePapers(req, res, next) {
        try {
            const { id } = req.params;
            const data = await assessmentCandidateService.getCandidatePapers(parseInt(id));
            return sendResponse(res, {
                success: true,
                message: 'Candidate papers fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async manageCandidatePapers(req, res, next) {
        try {
            const { id } = req.params;
            const { action, paper_ids } = req.body;
            const data = await assessmentCandidateService.manageCandidatePapers(parseInt(id), { action, paper_ids });
            return sendResponse(res, {
                success: true,
                message: data.message,
                data
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AssessmentCandidateController();
