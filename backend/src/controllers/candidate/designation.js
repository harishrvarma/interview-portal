'use strict';

const { sendResponse } = require('../../helpers/response');
const { ValidationError } = require('../../utils/errors');
const designationService = require('../../services/candidate/designation');

class DesignationController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await designationService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'designation_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Designations fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const designation = await designationService.getById(id);
            if (!designation) throw new ValidationError('Designation not found.');
            return sendResponse(res, {
                success: true,
                message: 'Designation fetched successfully',
                data: designation
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const data = { ...req.body };
            const designation = await designationService.create(data);
            return sendResponse(res, {
                success: true,
                message: 'Designation created successfully.',
                data: designation,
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
                bodyData.is_technical = bodyData.status;
                delete bodyData.status;
            }
            await designationService.update(id, bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Designation updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await designationService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Designation deleted successfully.'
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
            const result = await designationService.massDelete(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.deletedCount} designations deleted successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new DesignationController();
