'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const categoryService = require('../services/category');

class CategoryController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await categoryService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'path_ids',
                sort_dir: sort_dir || 'ASC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Categories fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getOptions(req, res, next) {
        try {
            // Return ALL categories (active + inactive) for the admin grid panel
            const parentCategories = await categoryService.getCategoryHierarchyOptions(false, false);
            return sendResponse(res, {
                success: true,
                message: 'Category options fetched successfully',
                data: {
                    parentCategories
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const category = await categoryService.getById(id);
            if (!category) throw new ValidationError('Category not found.');
            return sendResponse(res, {
                success: true,
                message: 'Category fetched successfully',
                data: category
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const data = { ...req.body };
            const category = await categoryService.create(data);
            return sendResponse(res, {
                success: true,
                message: 'Category created successfully.',
                data: category,
                statusCode: 201
            });
        } catch (error) {
            next(error);
        }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            const bodyData = { ...req.body };
            await categoryService.update(id, bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Category updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await categoryService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Category deleted successfully.'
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
            const result = await categoryService.massDelete(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.deletedCount} categories deleted successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CategoryController();
