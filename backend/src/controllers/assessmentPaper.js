'use strict';

const { sendResponse } = require('../helpers/response');
const assessmentPaperService = require('../services/assessmentPaper');

class AssessmentPaperController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await assessmentPaperService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'assessment_paper_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Assessment papers fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getAssignedCandidates(req, res, next) {
        try {
            const { assessmentId } = req.params;
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await assessmentPaperService.getAssignedCandidates(assessmentId, {
                filters: req.body,
                page: page ? parseInt(page) : undefined,
                limit: limit ? parseInt(limit) : undefined,
                sort_by: sort_by || undefined,
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Assigned candidates fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getPapersForAssessment(req, res, next) {
        try {
            const { assessmentId } = req.params;
            const data = await assessmentPaperService.getPapersForAssessment(assessmentId);
            return sendResponse(res, {
                success: true,
                message: 'Assessment papers fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async assignCandidates(req, res, next) {
        try {
            const { assessmentId } = req.params;
            const { paper_id, candidate_ids } = req.body;
            await assessmentPaperService.assignCandidates(assessmentId, paper_id, candidate_ids);
            return sendResponse(res, {
                success: true,
                message: 'Paper assigned to candidates successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async unassignCandidates(req, res, next) {
        try {
            const { assessmentId } = req.params;
            const { paper_id, candidate_ids } = req.body;
            await assessmentPaperService.unassignCandidates(assessmentId, paper_id, candidate_ids);
            return sendResponse(res, {
                success: true,
                message: 'Paper unassigned from candidates successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async calculateResult(req, res, next) {
        try {
            const { assessmentPaperId } = req.params;
            const { candidate_id } = req.body || {};
            const adminId = req.admin ? req.admin.id : null;

            const data = await assessmentPaperService.calculateResult(assessmentPaperId, {
                candidateId: candidate_id || null,
                adminId
            });

            return sendResponse(res, {
                success: true,
                message: data.async ? 'Result calculation metadata loaded.' : 'Result calculated successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async startCalculate(req, res, next) {
        try {
            const { assessmentPaperId } = req.params;
            const adminId = req.admin ? req.admin.id : null;

            const data = await assessmentPaperService.startCalculate(assessmentPaperId, adminId);

            return sendResponse(res, {
                success: true,
                message: 'Result calculation started in background.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            const data = await assessmentPaperService.update(id, req.body);
            return sendResponse(res, {
                success: true,
                message: 'Assessment paper updated successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async extendTime(req, res, next) {
        try {
            const { id } = req.params;
            const { extra_minutes } = req.body;
            if (!extra_minutes || isNaN(parseInt(extra_minutes)) || parseInt(extra_minutes) <= 0) {
                const { ValidationError } = require('../utils/errors');
                throw new ValidationError('Valid extra_minutes integer is required.');
            }
            const data = await assessmentPaperService.extendPaperTime(id, parseInt(extra_minutes));
            return sendResponse(res, {
                success: true,
                message: 'Extra time extended globally for all participants of this drive paper.',
                data
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AssessmentPaperController();
