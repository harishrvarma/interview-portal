'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const departmentService = require('../services/department');

class DepartmentController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await departmentService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'department_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Departments fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const department = await departmentService.getById(id);
            if (!department) throw new ValidationError('Department not found.');
            return sendResponse(res, {
                success: true,
                message: 'Department fetched successfully',
                data: department
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const data = { ...req.body };
            const department = await departmentService.create(data);
            return sendResponse(res, {
                success: true,
                message: 'Department created successfully.',
                data: department,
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
            await departmentService.update(id, bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Department updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await departmentService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Department deleted successfully.'
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new DepartmentController();
