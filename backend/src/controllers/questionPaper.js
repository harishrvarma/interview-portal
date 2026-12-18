'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const questionPaperService = require('../services/questionPaper');
const Helper = require('../helpers/data');

class QuestionPaperController {
    async getOptions(req, res, next) {
        try {
            const data = await questionPaperService.getOptions();
            return sendResponse(res, {
                success: true,
                message: 'Options fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getQuestionPapers(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const filters = req.body || {};

            const data = await questionPaperService.get({
                filters,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'paper_id',
                sort_dir: sort_dir || 'DESC'
            });

            return sendResponse(res, {
                success: true,
                message: 'Question papers fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingleTab(req, res, next) {
        try {
            const { id, tabName } = req.params;
            const data = await questionPaperService.getQuestionPaperTab(id, tabName);

            if (tabName === 'questions' && data && data.sections) {
                for (const section of data.sections) {
                    if (section.questions) {
                        for (const q of section.questions) {
                            if (q.question_text) {
                                q.question_text = Helper.cleanMediaUrls(q.question_text);
                            }
                        }
                    }
                }
            }

            return sendResponse(res, {
                success: true,
                message: 'Question paper tab details fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async createQuestionPaper(req, res, next) {
        try {
            const bodyData = { ...req.body };

            // Inject created_by_id from auth state
            if (req.admin && req.admin.id) {
                bodyData.created_by_id = req.admin.id;
            }

            // Standardize nullable integers
            if ('category_id' in bodyData) {
                if (Array.isArray(bodyData.category_id)) {
                    bodyData.category_id = bodyData.category_id.map(cid => parseInt(cid, 10)).filter(Boolean);
                } else if (bodyData.category_id !== '' && bodyData.category_id !== null) {
                    bodyData.category_id = [parseInt(bodyData.category_id, 10)].filter(Boolean);
                } else {
                    bodyData.category_id = [];
                }
            }
            if ('designation_id' in bodyData) {
                bodyData.designation_id = bodyData.designation_id !== '' && bodyData.designation_id !== null
                    ? parseInt(bodyData.designation_id, 10)
                    : null;
            }
            if ('policy_id' in bodyData) {
                bodyData.policy_id = bodyData.policy_id !== '' && bodyData.policy_id !== null
                    ? parseInt(bodyData.policy_id)
                    : null;
            }
            if ('duration_minutes' in bodyData) {
                bodyData.duration_minutes = bodyData.duration_minutes !== '' && bodyData.duration_minutes !== null
                    ? parseInt(bodyData.duration_minutes)
                    : null;
            }
            if ('total_marks' in bodyData) {
                bodyData.total_marks = bodyData.total_marks !== '' && bodyData.total_marks !== null
                    ? parseFloat(bodyData.total_marks)
                    : null;
            }
            if ('status_id' in bodyData) {
                bodyData.status_id = bodyData.status_id !== '' && bodyData.status_id !== null
                    ? parseInt(bodyData.status_id)
                    : 1;
            }
            if ('difficulty_level' in bodyData) {
                bodyData.difficulty_level = bodyData.difficulty_level !== '' && bodyData.difficulty_level !== null
                    ? (isNaN(bodyData.difficulty_level) ? bodyData.difficulty_level : parseInt(bodyData.difficulty_level))
                    : null;
            }

            const paper = await questionPaperService.create(bodyData);

            return sendResponse(res, {
                success: true,
                message: 'Question paper created successfully',
                data: paper,
                statusCode: 201
            });
        } catch (error) {
            next(error);
        }
    }

    async updateQuestionPaperTab(req, res, next) {
        try {
            const { id, tabName } = req.params;
            const bodyData = { ...req.body };

            // Standardize nullable integers
            if ('category_id' in bodyData) {
                if (Array.isArray(bodyData.category_id)) {
                    bodyData.category_id = bodyData.category_id.map(cid => parseInt(cid, 10)).filter(Boolean);
                } else if (bodyData.category_id !== '' && bodyData.category_id !== null) {
                    bodyData.category_id = [parseInt(bodyData.category_id, 10)].filter(Boolean);
                } else {
                    bodyData.category_id = [];
                }
            }
            if ('designation_id' in bodyData) {
                bodyData.designation_id = bodyData.designation_id !== '' && bodyData.designation_id !== null
                    ? parseInt(bodyData.designation_id, 10)
                    : null;
            }
            if ('policy_id' in bodyData) {
                bodyData.policy_id = bodyData.policy_id !== '' && bodyData.policy_id !== null
                    ? parseInt(bodyData.policy_id)
                    : null;
            }
            if ('duration_minutes' in bodyData) {
                bodyData.duration_minutes = bodyData.duration_minutes !== '' && bodyData.duration_minutes !== null
                    ? parseInt(bodyData.duration_minutes)
                    : null;
            }
            if ('total_marks' in bodyData) {
                bodyData.total_marks = bodyData.total_marks !== '' && bodyData.total_marks !== null
                    ? parseInt(bodyData.total_marks, 10)
                    : null;
            }
            if ('status_id' in bodyData) {
                bodyData.status_id = bodyData.status_id !== '' && bodyData.status_id !== null
                    ? parseInt(bodyData.status_id)
                    : 1;
            }
            if ('difficulty_level' in bodyData) {
                bodyData.difficulty_level = bodyData.difficulty_level !== '' && bodyData.difficulty_level !== null
                    ? (isNaN(bodyData.difficulty_level) ? bodyData.difficulty_level : parseInt(bodyData.difficulty_level))
                    : null;
            }

            await questionPaperService.update(id, tabName, bodyData);

            return sendResponse(res, {
                success: true,
                message: 'Question paper updated successfully'
            });
        } catch (error) {
            next(error);
        }
    }

    async getSectionWiseDetails(req, res, next) {
        try {
            const { id } = req.params;
            const data = await questionPaperService.getSectionWisePaperDetails(id);

            // Prepend base URL to question_text for each question in each section
            if (data && data.sections) {
                for (const section of data.sections) {
                    if (section.questions) {
                        for (const q of section.questions) {
                            if (q.question_text) {
                                q.question_text = Helper.cleanMediaUrls(q.question_text);
                            }
                        }
                    }
                }
            }

            return sendResponse(res, {
                success: true,
                message: 'Section wise details fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async massUpdateStatus(req, res, next) {
        try {
            const { ids, payload } = req.body;
            if (!ids || !Array.isArray(ids)) {
                throw new ValidationError('IDs array is required.');
            }
            const status = parseInt(payload?.status);
            if (isNaN(status)) {
                throw new ValidationError('status must be a number.');
            }
            const processedIds = [];
            for (const id of ids) {
                if (id === null || id === undefined) continue;
                if (!isNaN(id)) {
                    processedIds.push(parseInt(id));
                } else {
                    const dec = await Helper.decryptValue(id);
                    processedIds.push(parseInt(dec));
                }
            }
            await questionPaperService.massUpdateStatus(processedIds, status);
            return sendResponse(res, {
                success: true,
                message: 'Status updated successfully'
            });
        } catch (error) {
            next(error);
        }
    }



    async getStatusOptions(req, res, next) {
        try {
            const { ids } = { ...req.query, ...req.body };
            const options = await questionPaperService.getQuestionPaperStatusOptions(ids);
            return sendResponse(res, {
                success: true,
                message: 'Status options fetched successfully',
                data: options
            });
        } catch (error) {
            next(error);
        }
    }

    async massUnarchive(req, res, next) {
        try {
            const { ids } = req.body;
            if (!Array.isArray(ids) || ids.length === 0) throw new ValidationError('ids must be a non-empty array.');
            const result = await questionPaperService.massUnarchive(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.restoredCount} question papers unarchived successfully.`,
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
            const result = await questionPaperService.massDelete(ids);
            
            let message = '';
            if (result.deletedCount > 0 && result.skippedCount > 0) {
                message = `${result.deletedCount} question paper(s) archived successfully. ${result.skippedCount} question paper(s) skipped (status is not deletable).`;
            } else if (result.deletedCount > 0) {
                message = `${result.deletedCount} question paper(s) archived successfully.`;
            } else {
                message = `No question papers archived. All ${result.skippedCount} question paper(s) skipped (status is not deletable).`;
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

module.exports = new QuestionPaperController();
