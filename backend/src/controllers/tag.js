'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const tagService = require('../services/tag');

class TagController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await tagService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'position',
                sort_dir: sort_dir || 'ASC'
            });
            return sendResponse(res, {
                success: true,
                message: 'Tags fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const tag = await tagService.getById(id);
            if (!tag) throw new ValidationError('Tag not found.');
            return sendResponse(res, {
                success: true,
                message: 'Tag fetched successfully',
                data: tag
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const tag = await tagService.create(req.body);
            return sendResponse(res, {
                success: true,
                message: 'Tag created successfully.',
                data: tag,
                statusCode: 201
            });
        } catch (error) {
            next(error);
        }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            const tag = await tagService.update(id, req.body);
            return sendResponse(res, {
                success: true,
                message: 'Tag updated successfully.',
                data: tag
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await tagService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Tag deleted successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async getOptions(req, res, next) {
        try {
            const helper = require('../helpers/data');
            const statusOptions = await helper.getColumnOptions('is_active');
            return sendResponse(res, {
                success: true,
                message: 'Tag options fetched successfully',
                data: {
                    statusOptions
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async massDelete(req, res, next) {
        try {
            const { ids } = req.body;
            if (!ids || !Array.isArray(ids) || ids.length === 0) {
                throw new ValidationError('ids array is required.');
            }
            const result = await tagService.massDelete(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.deletedCount} tags deleted successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new TagController();
