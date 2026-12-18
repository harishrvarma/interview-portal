'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const adminRoleService = require('../services/adminRole');

class AdminRoleController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await adminRoleService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'role_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Admin Roles fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const role = await adminRoleService.getById(id);
            if (!role) throw new ValidationError('Role not found.');
            return sendResponse(res, {
                success: true,
                message: 'Role fetched successfully',
                data: role
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const data = { ...req.body };
            const role = await adminRoleService.create(data);
            return sendResponse(res, {
                success: true,
                message: 'Role created successfully.',
                data: role,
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
            await adminRoleService.update(id, bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Role updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await adminRoleService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Role deleted successfully.'
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AdminRoleController();
