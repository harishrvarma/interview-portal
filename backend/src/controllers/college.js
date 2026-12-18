'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const collegeService = require('../services/college');

class CollegeController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await collegeService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'college_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Colleges fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const college = await collegeService.getById(id);
            if (!college) throw new ValidationError('College not found.');
            return sendResponse(res, {
                success: true,
                message: 'College fetched successfully',
                data: college
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const data = { ...req.body };
            const college = await collegeService.create(data);
            return sendResponse(res, {
                success: true,
                message: 'College created successfully.',
                data: college,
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
            if ('status' in bodyData) {
                bodyData.is_active = bodyData.status;
                delete bodyData.status;
            }
            await collegeService.update(id, bodyData);
            return sendResponse(res, {
                success: true,
                message: 'College updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await collegeService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'College deleted successfully.'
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
            const result = await collegeService.massDelete(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.deletedCount} colleges deleted successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CollegeController();
