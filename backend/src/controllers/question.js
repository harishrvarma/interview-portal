'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const questionService = require('../services/question');
const questionImportService = require('../services/questionImport');
const Helper = require('../helpers/data');

class QuestionController {
    async getOptions(req, res, next) {
        try {
            const data = await questionService.getOptions();
            return sendResponse(res, {
                success: true,
                message: 'Options fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async checkCodeExists(req, res, next) {
        try {
            const { code, excludeId } = req.query;
            if (!code) {
                throw new ValidationError('Code parameter is required.');
            }
            let exists = false;
            try {
                await questionService.checkDuplicateCode(code, excludeId ? parseInt(excludeId) : null);
            } catch (err) {
                exists = true;
            }
            return sendResponse(res, {
                success: true,
                data: { exists }
            });
        } catch (error) {
            next(error);
        }
    }

    async getExistingCodes(req, res, next) {
        try {
            const codes = await questionService.getExistingCodes();
            return sendResponse(res, {
                success: true,
                data: codes
            });
        } catch (error) {
            next(error);
        }
    }

    async getQuestions(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const filters = req.body || {};

            const data = await questionService.get({
                filters,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'question_id',
                sort_dir: sort_dir || 'DESC'
            });

            if (data && data.grid_rows) {
                data.grid_rows = data.grid_rows.map(row => {
                    if (row.question_text) {
                        row.question_text = Helper.cleanMediaUrls(row.question_text);
                    }
                    return row;
                });
            }

            return sendResponse(res, {
                success: true,
                message: 'Questions fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingleTab(req, res, next) {
        try {
            const { id, tabName } = req.params;
            const data = await questionService.getQuestionTab(id, tabName);

            if (tabName === 'info' && data && data.question) {
                if (data.question.question_text) {
                    data.question.question_text = Helper.cleanMediaUrls(data.question.question_text);
                }
            }

            return sendResponse(res, {
                success: true,
                message: 'Question tab details fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async createQuestion(req, res, next) {
        try {
            const bodyData = { ...req.body };

            // Inject creator from login admin
            if (req.admin && req.admin.id) {
                bodyData.created_by_id = req.admin.id;
            }

            // Convert types
            if ('question_type_id' in bodyData) {
                bodyData.question_type_id = bodyData.question_type_id !== '' && bodyData.question_type_id !== null
                    ? parseInt(bodyData.question_type_id)
                    : null;
            }
            if ('status_id' in bodyData) {
                bodyData.status_id = bodyData.status_id !== '' && bodyData.status_id !== null
                    ? parseInt(bodyData.status_id)
                    : 1;
            }
            if ('source_id' in bodyData) {
                bodyData.source_id = bodyData.source_id !== '' && bodyData.source_id !== null && bodyData.source_id !== undefined
                    ? parseInt(bodyData.source_id)
                    : null;
            }

            const question = await questionService.create(bodyData);

            const rawQuestion = question.toJSON ? question.toJSON() : question;
            if (rawQuestion.question_text) {
                rawQuestion.question_text = Helper.cleanMediaUrls(rawQuestion.question_text);
            }

            return sendResponse(res, {
                success: true,
                message: 'Question created successfully',
                data: rawQuestion,
                statusCode: 201
            });
        } catch (error) {
            next(error);
        }
    }

    async updateQuestionTab(req, res, next) {
        try {
            const { id, tabName } = req.params;
            const bodyData = { ...req.body };

            // Convert type fields if in body
            if (tabName === 'info') {
                if ('question_type_id' in bodyData) {
                    bodyData.question_type_id = bodyData.question_type_id !== '' && bodyData.question_type_id !== null
                        ? parseInt(bodyData.question_type_id)
                        : null;
                }
                if ('status_id' in bodyData) {
                    bodyData.status_id = bodyData.status_id !== '' && bodyData.status_id !== null
                        ? parseInt(bodyData.status_id)
                        : 1;
                }
                if ('source_id' in bodyData) {
                    bodyData.source_id = bodyData.source_id !== '' && bodyData.source_id !== null && bodyData.source_id !== undefined
                        ? parseInt(bodyData.source_id)
                        : null;
                }
            }

            const updatedQuestion = await questionService.update(id, tabName, bodyData);

            return sendResponse(res, {
                success: true,
                message: 'Question updated successfully',
                data: updatedQuestion
            });
        } catch (error) {
            next(error);
        }
    }

    async massUpdateStatus(req, res, next) {
        try {
            const { ids, payload } = req.body;

            if (!Array.isArray(ids) || ids.length === 0)
                throw new ValidationError('ids must be a non-empty array.');

            const status = parseInt(payload?.status);
            if (isNaN(status))
                throw new ValidationError('status must be a number.');

            const result = await questionService.massUpdateStatus(ids, status);
            return sendResponse(res, {
                success: true,
                message: `Status updated successfully. ${result.updatedCount} updated, ${result.skippedCount} skipped.`
            });
        } catch (error) {
            next(error);
        }
    }


    async getStatusOptions(req, res, next) {
        try {
            const { ids } = { ...req.query, ...req.body };
            const options = await questionService.getQuestionStatusOptions(ids);
            return sendResponse(res, {
                success: true,
                message: 'Status options fetched successfully',
                data: options
            });
        } catch (error) {
            next(error);
        }
    }

    async uploadImage(req, res, next) {
        try {
            if (!req.file) {
                throw new ValidationError('No file uploaded.');
            }
            if (req.file.size > 2 * 1024 * 1024) {
                const fs = require('fs');
                if (req.file.path && fs.existsSync(req.file.path)) {
                    fs.unlinkSync(req.file.path);
                }
                throw new ValidationError('Uploaded image size cannot exceed 2 MB.');
            }
            const questionCode = req.query?.question_code || req.body?.question_code || '';
            const relativePath = questionCode
                ? `public/question/media/${questionCode}/${req.file.filename}`
                : `public/question/media/${req.file.filename}`;
            return sendResponse(res, {
                success: true,
                message: 'Image uploaded successfully',
                data: {
                    filePath: relativePath,
                    fileName: req.file.filename
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async uploadOptionImage(req, res, next) {
        try {
            if (!req.file) {
                throw new ValidationError('No file uploaded.');
            }
            if (req.file.size > 2 * 1024 * 1024) {
                const fs = require('fs');
                if (req.file.path && fs.existsSync(req.file.path)) {
                    fs.unlinkSync(req.file.path);
                }
                throw new ValidationError('Uploaded image size cannot exceed 2 MB.');
            }
            const questionCode = req.query?.question_code || req.body?.question_code || '';
            const relativePath = questionCode
                ? `public/question/media/${questionCode}/${req.file.filename}`
                : `public/question/media/${req.file.filename}`;
            return sendResponse(res, {
                success: true,
                message: 'Image uploaded successfully',
                data: {
                    filePath: relativePath,
                    fileName: req.file.filename
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async validateImport(req, res, next) {
        try {
            const { csvText } = req.body;
            if (!csvText) {
                throw new ValidationError('CSV content is required.');
            }
            const adminId = req.admin ? req.admin.id : 1;
            const result = await questionImportService.validate(csvText, adminId);
            // Delete insertData to avoid sending massive JSON over the network
            delete result.insertData;
            return sendResponse(res, {
                success: true,
                message: 'CSV validation completed',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async saveImport(req, res, next) {
        try {
            const { csvText, insertData } = req.body;
            let dataToSave = insertData;
            if (csvText) {
                const adminId = req.admin ? req.admin.id : 1;
                const validationResult = await questionImportService.validate(csvText, adminId);
                dataToSave = validationResult.insertData;
            }
            if (!dataToSave) {
                throw new ValidationError('Insert data or CSV content is required.');
            }
            const result = await questionImportService.save(dataToSave);
            return sendResponse(res, {
                success: true,
                message: 'Questions imported successfully',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async runNodeCode(req, res, next) {
        try {
            const { code, testCases, configJson } = req.body;
            if (!code) {
                throw new ValidationError('Code is required.');
            }
            if (!Array.isArray(testCases)) {
                throw new ValidationError('testCases must be an array.');
            }
            const data = await questionService.runNodeCode(code, testCases, configJson);
            return sendResponse(res, {
                success: true,
                message: 'Code run execution completed successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async massDelete(req, res, next) {
        try {
            const { ids } = req.body;
            if (!Array.isArray(ids) || ids.length === 0) {
                throw new ValidationError('ids must be a non-empty array.');
            }
            const result = await questionService.massDelete(ids);
            
            let message = '';
            if (result.deletedCount > 0 && result.skippedCount > 0) {
                message = `${result.deletedCount} question(s) archived successfully. ${result.skippedCount} question(s) skipped (status is not deletable).`;
            } else if (result.deletedCount > 0) {
                message = `${result.deletedCount} question(s) archived successfully.`;
            } else {
                message = `No questions archived. All ${result.skippedCount} question(s) skipped (status is not deletable).`;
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

    async massUnarchive(req, res, next) {
        try {
            const { ids } = req.body;
            if (!Array.isArray(ids) || ids.length === 0) throw new ValidationError('ids must be a non-empty array.');
            const result = await questionService.massUnarchive(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.restoredCount} questions unarchived successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async getTagOptions(req, res, next) {
        try {
            const data = await questionService.getTagOptions();
            return sendResponse(res, {
                success: true,
                message: 'Tag options fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getQuestionTags(req, res, next) {
        try {
            const { id } = req.params;
            const data = await questionService.getQuestionTags(id);
            return sendResponse(res, {
                success: true,
                message: 'Question tags fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async updateQuestionTags(req, res, next) {
        try {
            const { id } = req.params;
            const { tag_names = [] } = req.body;
            const data = await questionService.updateQuestionTags(id, tag_names);
            return sendResponse(res, {
                success: true,
                message: 'Tags updated successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async massAddTag(req, res, next) {
        try {
            const { ids, select_all, payload } = req.body;
            const filters = req.body.filterValues || {};
            const result = await questionService.massAddTag({ ids, select_all, payload, filterValues: filters });
            return sendResponse(res, {
                success: true,
                message: `Tag "${result.tag_name}" added to ${result.addedCount} question(s).`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async massRemoveTag(req, res, next) {
        try {
            const { ids, select_all, payload } = req.body;
            const filters = req.body.filterValues || {};
            const result = await questionService.massRemoveTag({ ids, select_all, payload, filterValues: filters });
            return sendResponse(res, {
                success: true,
                message: `Tag removed from ${result.removedCount} question mapping(s).`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async massClearTags(req, res, next) {
        try {
            const { ids, select_all } = req.body;
            const filters = req.body.filterValues || {};
            const result = await questionService.massClearTags({ ids, select_all, filterValues: filters });
            return sendResponse(res, {
                success: true,
                message: `All tags cleared from ${result.clearedCount} question(s).`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new QuestionController();
