'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const assessmentService = require('../services/assessment');
const Helper = require('../helpers/data');

class AssessmentController {
    async getOptions(req, res, next) {
        try {
            const data = await assessmentService.getOptions();
            return sendResponse(res, {
                success: true,
                message: 'Options fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async generateUrlKey(req, res, next) {
        try {
            const key = await assessmentService.generateUniqueUrlKey();
            return sendResponse(res, {
                success: true,
                message: 'URL key generated successfully',
                data: { url_key: key }
            });
        } catch (error) {
            next(error);
        }
    }

    async generatePaperUrlKey(req, res, next) {
        try {
            const key = await assessmentService.generateUniquePaperUrlKey();
            return sendResponse(res, {
                success: true,
                message: 'Paper URL key generated successfully',
                data: { url_key: key }
            });
        } catch (error) {
            next(error);
        }
    }

    async getMappedRelations(req, res, next) {
        try {
            const { college_ids, course_ids } = req.query;

            // Convert comma-separated string to arrays of numbers
            const collegeIdArray = college_ids
                ? college_ids.split(',').map(Number).filter(Boolean)
                : [];
            const courseIdArray = course_ids
                ? course_ids.split(',').map(Number).filter(Boolean)
                : [];

            if (collegeIdArray.length === 0) {
                return sendResponse(res, {
                    success: true,
                    message: 'Mapped relations fetched successfully',
                    data: { courses: [], branches: [] }
                });
            }

            const data = await assessmentService.getMappedRelations(
                collegeIdArray,
                courseIdArray.length > 0 ? courseIdArray : null
            );

            return sendResponse(res, {
                success: true,
                message: 'Mapped relations fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getAssessments(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const filters = req.body || {};

            const data = await assessmentService.get({
                filters,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'assessment_id',
                sort_dir: sort_dir || 'DESC'
            });

            return sendResponse(res, {
                success: true,
                message: 'Drives fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingleTab(req, res, next) {
        try {
            const { id, tabName } = req.params;
            const data = await assessmentService.getAssessmentTab(id, tabName);
            return sendResponse(res, {
                success: true,
                message: 'Drive tab details fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async createAssessment(req, res, next) {
        try {
            const bodyData = { ...req.body };

            // Inject created_by_id from auth state
            if (req.admin && req.admin.id) {
                bodyData.created_by_id = req.admin.id;
            }

            // Standardize nullable integers
            if ('template_id' in bodyData) {
                bodyData.template_id = bodyData.template_id !== '' && bodyData.template_id !== null
                    ? parseInt(bodyData.template_id)
                    : null;
            }
            if ('assessment_type_id' in bodyData) {
                bodyData.assessment_type_id = bodyData.assessment_type_id !== '' && bodyData.assessment_type_id !== null
                    ? parseInt(bodyData.assessment_type_id)
                    : null;
            }
            if ('approved_by_id' in bodyData) {
                bodyData.approved_by_id = bodyData.approved_by_id !== '' && bodyData.approved_by_id !== null
                    ? parseInt(bodyData.approved_by_id)
                    : null;
            }
            if ('max_attempts' in bodyData) {
                bodyData.max_attempts = bodyData.max_attempts !== '' && bodyData.max_attempts !== null
                    ? parseInt(bodyData.max_attempts)
                    : null;
            }

            const assessment = await assessmentService.create(bodyData);

            return sendResponse(res, {
                success: true,
                message: 'Drive created successfully',
                data: assessment,
                statusCode: 201
            });
        } catch (error) {
            next(error);
        }
    }

    async updateAssessmentTab(req, res, next) {
        try {
            const { id, tabName } = req.params;
            const bodyData = { ...req.body };

            // Standardize nullable integers
            if ('template_id' in bodyData) {
                bodyData.template_id = bodyData.template_id !== '' && bodyData.template_id !== null
                    ? parseInt(bodyData.template_id)
                    : null;
            }
            if ('assessment_type_id' in bodyData) {
                bodyData.assessment_type_id = bodyData.assessment_type_id !== '' && bodyData.assessment_type_id !== null
                    ? parseInt(bodyData.assessment_type_id)
                    : null;
            }
            if ('approved_by_id' in bodyData) {
                bodyData.approved_by_id = bodyData.approved_by_id !== '' && bodyData.approved_by_id !== null
                    ? parseInt(bodyData.approved_by_id)
                    : null;
            }
            if ('max_attempts' in bodyData) {
                bodyData.max_attempts = bodyData.max_attempts !== '' && bodyData.max_attempts !== null
                    ? parseInt(bodyData.max_attempts)
                    : null;
            }

            await assessmentService.update(id, tabName, bodyData);

            return sendResponse(res, {
                success: true,
                message: 'Drive updated successfully'
            });
        } catch (error) {
            next(error);
        }
    }

    async mapPaper(req, res, next) {
        try {
            const { id } = req.params;
            const { paper_id } = req.body;
            if (!paper_id) {
                throw new ValidationError('paper_id is required');
            }
            const data = await assessmentService.mapPaper(id, parseInt(paper_id));
            return sendResponse(res, {
                success: true,
                message: 'Paper mapped successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async unmapPaper(req, res, next) {
        try {
            const { id, paperId } = req.params;
            if (!paperId) {
                throw new ValidationError('paperId is required');
            }
            await assessmentService.unmapPaper(id, parseInt(paperId));
            return sendResponse(res, {
                success: true,
                message: 'Paper unmapped successfully'
            });
        } catch (error) {
            next(error);
        }
    }

    async updateStatus(req, res, next) {
        try {
            const { id } = req.params;
            const { assessment_status_id } = req.body;
            if (assessment_status_id === undefined || assessment_status_id === null) {
                throw new ValidationError('assessment_status_id is required');
            }
            await assessmentService.updateStatus(id, parseInt(assessment_status_id));
            return sendResponse(res, {
                success: true,
                message: 'Assessment status updated successfully'
            });
        } catch (error) {
            next(error);
        }
    }



    async massUnarchive(req, res, next) {
        try {
            const { ids } = req.body;
            if (!Array.isArray(ids) || ids.length === 0) throw new ValidationError('ids must be a non-empty array.');
            const result = await assessmentService.massUnarchive(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.restoredCount} drives unarchived successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async massDelete(req, res, next) {
        try {
            const { ids } = req.body;
            if (!Array.isArray(ids) || ids.length === 0) throw new ValidationError('ids must be a non-empty array.');
            const result = await assessmentService.massDelete(ids);
            
            let message = '';
            if (result.deletedCount > 0 && result.skippedCount > 0) {
                message = `${result.deletedCount} drive(s) archived successfully. ${result.skippedCount} drive(s) skipped (status is not deletable).`;
            } else if (result.deletedCount > 0) {
                message = `${result.deletedCount} drive(s) archived successfully.`;
            } else {
                message = `No drives archived. All ${result.skippedCount} drive(s) skipped (status is not deletable).`;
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

    async getMappedCandidates(req, res, next) {
        try {
            const { id } = req.params;
            const data = await assessmentService.getMappedCandidates(id);
            return sendResponse(res, {
                success: true,
                message: 'Mapped candidates fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSelectableCandidates(req, res, next) {
        try {
            const { id } = req.params;
            const data = await assessmentService.getSelectableCandidates(id);
            return sendResponse(res, {
                success: true,
                message: 'Selectable candidates fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async searchCandidatesForMapping(req, res, next) {
        try {
            const { id } = req.params;
            const { search, show_only_unmapped } = req.query;
            const data = await assessmentService.searchCandidatesForMapping(id, {
                search: search || '',
                show_only_unmapped: show_only_unmapped !== undefined ? parseInt(show_only_unmapped) : 1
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

    async mapCandidate(req, res, next) {
        try {
            const { id } = req.params;
            const candidateIds = Array.isArray(req.body.candidate_ids) 
                ? req.body.candidate_ids 
                : (req.body.candidate_id ? [req.body.candidate_id] : []);
                
            if (candidateIds.length === 0) {
                throw new ValidationError('candidate_ids array is required');
            }
            const adminId = req.admin ? req.admin.id : (req.user ? req.user.id : 1);
            const data = await assessmentService.mapCandidate(id, candidateIds, adminId);
            return sendResponse(res, {
                success: true,
                message: `${data.mapped_count} candidate(s) mapped successfully`,
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async unmapCandidate(req, res, next) {
        try {
            const { id, assessmentCandidateId } = req.params;
            if (!assessmentCandidateId) {
                throw new ValidationError('assessmentCandidateId is required');
            }
            await assessmentService.unmapCandidate(id, parseInt(assessmentCandidateId));
            return sendResponse(res, {
                success: true,
                message: 'Candidate unmapped successfully'
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AssessmentController();
