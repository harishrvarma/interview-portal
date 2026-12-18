'use strict';

const { sendResponse } = require('../../../helpers/response');
const { ValidationError } = require('../../../utils/errors');
const collegeCourseBranchService = require('../../../services/college/course/branch');

class CollegeCourseBranchController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await collegeCourseBranchService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'branch_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Branches fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const branch = await collegeCourseBranchService.getById(id);
            if (!branch) throw new ValidationError('Branch not found.');
            return sendResponse(res, {
                success: true,
                message: 'Branch fetched successfully',
                data: branch
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const data = { ...req.body };
            const branch = await collegeCourseBranchService.create(data);
            return sendResponse(res, {
                success: true,
                message: 'Branch created successfully.',
                data: branch,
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
            await collegeCourseBranchService.update(id, bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Branch updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await collegeCourseBranchService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Branch deleted successfully.'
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
            const result = await collegeCourseBranchService.massDelete(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.deletedCount} branches deleted successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CollegeCourseBranchController();
