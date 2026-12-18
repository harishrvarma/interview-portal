'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const candidateService = require('../services/candidate');
const {
    College,
    Designation,
    CollegeCourse,
    CollegeCourseBranch,
    CollegeCourseBranchMap
} = require('../models');
const categoryService = require('../services/category');

class CandidateController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await candidateService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'candidate_id',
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

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const candidate = await candidateService.getById(id);
            if (!candidate) throw new ValidationError('Candidate not found.');
            return sendResponse(res, {
                success: true,
                message: 'Candidate fetched successfully',
                data: candidate
            });
        } catch (error) {
            next(error);
        }
    }

    async getOptions(req, res, next) {
        try {
            const [
                colleges,
                designations,
                courses,
                branches,
                courseBranchMaps,
                categories
            ] = await Promise.all([
                College.findAll({
                    where: { is_active: 1 },
                    attributes: ['college_id', 'name'],
                    order: [['name', 'ASC']]
                }),
                Designation.findAll({
                    attributes: ['designation_id', 'name', 'is_technical'],
                    order: [['name', 'ASC']]
                }),
                CollegeCourse.findAll({
                    where: { is_active: 1 },
                    attributes: ['course_id', 'display_label', 'course_code'],
                    order: [['display_label', 'ASC']]
                }),
                CollegeCourseBranch.findAll({
                    where: { is_active: 1 },
                    attributes: ['branch_id', 'display_label', 'branch_code'],
                    order: [['display_label', 'ASC']]
                }),
                CollegeCourseBranchMap.findAll({
                    where: { is_active: 1 },
                    attributes: ['course_id', 'branch_id']
                }),
                categoryService.getCategoryHierarchyOptions()
            ]);

            return sendResponse(res, {
                success: true,
                message: 'Global options fetched successfully',
                data: {
                    colleges,
                    designations,
                    courses,
                    branches,
                    courseBranchMaps,
                    categories
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async savePersonal(req, res, next) {
        try {
            const result = await candidateService.savePersonal(req.body);
            return sendResponse(res, {
                success: true,
                message: 'Personal details saved successfully.',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async saveAcademic(req, res, next) {
        try {
            const result = await candidateService.saveAcademic(req.body);
            return sendResponse(res, {
                success: true,
                message: 'Academic details saved successfully.',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async saveDocuments(req, res, next) {
        try {
            const resumeFile = req.files && req.files.resume ? req.files.resume[0] : null;
            const photoFile = req.files && req.files.profile_photo ? req.files.profile_photo[0] : null;

            const result = await candidateService.saveDocuments({
                candidate_id: req.body.candidate_id,
                linkedin_url: req.body.linkedin_url,
                github_url: req.body.github_url,
                portfolio_url: req.body.portfolio_url,
                resumeFile,
                photoFile
            });

            return sendResponse(res, {
                success: true,
                message: 'Documents saved successfully.',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async getStatusOptions(req, res, next) {
        try {
            const { ids } = { ...req.query, ...req.body };
            const { CandidateStatus, Candidate } = require('../models');
            const statuses = await CandidateStatus.findAll({
                order: [['status_id', 'ASC']],
                raw: true
            });

            let allowedStatusIds = null;

            if (ids) {
                const idList = (Array.isArray(ids) ? ids : String(ids).split(',')).map(Number).filter(Boolean);
                if (idList.length > 0) {
                    const candidates = await Candidate.findAll({
                        where: { candidate_id: idList },
                        attributes: ['candidate_status_id'],
                        raw: true
                    });

                    for (const candidate of candidates) {
                        const currentStatusId = candidate.candidate_status_id;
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
                message: 'Status options fetched successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async massUpdateStatus(req, res, next) {
        try {
            const { ids, payload } = req.body;
            if (!ids || !Array.isArray(ids)) throw new ValidationError('ids array is required.');
            
            let statusId = req.body.candidate_status_id;
            if (statusId === undefined || statusId === null) {
                statusId = payload?.candidate_status_id;
            }
            if (statusId === undefined || statusId === null) throw new ValidationError('candidate_status_id is required.');

            await candidateService.massUpdateStatus(ids, parseInt(statusId));
            return sendResponse(res, {
                success: true,
                message: 'Candidate statuses updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async getActiveOptions(req, res, next) {
        try {
            const data = [
                { value: '1', label: 'Yes' },
                { value: '0', label: 'No' }
            ];
            return sendResponse(res, {
                success: true,
                message: 'Active options fetched successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async massUpdateActiveStatus(req, res, next) {
        try {
            const { ids, payload } = req.body;
            if (!ids || !Array.isArray(ids)) throw new ValidationError('ids array is required.');
            
            let isActive = req.body.is_active;
            if (isActive === undefined || isActive === null) {
                isActive = payload?.is_active;
            }
            if (isActive === undefined || isActive === null) throw new ValidationError('is_active is required.');

            await candidateService.massUpdateActiveStatus(ids, parseInt(isActive));
            return sendResponse(res, {
                success: true,
                message: 'Candidate active statuses updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async massUnarchive(req, res, next) {
        try {
            const { ids } = req.body;
            if (!ids || !Array.isArray(ids)) throw new ValidationError('ids array is required.');
            await candidateService.massUnarchive(ids);
            return sendResponse(res, {
                success: true,
                message: 'Candidates unarchived successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async massDelete(req, res, next) {
        try {
            const { ids } = req.body;
            if (!ids || !Array.isArray(ids) || ids.length === 0) throw new ValidationError('ids array is required.');
            const result = await candidateService.massDelete(ids);
            
            let message = '';
            if (result.deletedCount > 0 && result.skippedCount > 0) {
                message = `${result.deletedCount} candidate(s) archived successfully. ${result.skippedCount} candidate(s) skipped (status is not deletable).`;
            } else if (result.deletedCount > 0) {
                message = `${result.deletedCount} candidate(s) archived successfully.`;
            } else {
                message = `No candidates archived. All ${result.skippedCount} candidate(s) skipped (status is not deletable).`;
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
}

module.exports = new CandidateController();
