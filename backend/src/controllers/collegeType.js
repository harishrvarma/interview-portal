'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const service = require('../services/collegeType');

class CollegeTypeController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await service.get({ filters: req.body, page: parseInt(page) || 1, limit: parseInt(limit) || 10, sort_by, sort_dir });
            return sendResponse(res, { success: true, message: 'College types fetched successfully', data });
        } catch (error) { next(error); }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const record = await service.getById(id);
            if (!record) throw new ValidationError('College type not found.');
            return sendResponse(res, { success: true, message: 'College type fetched successfully', data: record });
        } catch (error) { next(error); }
    }

    async create(req, res, next) {
        try {
            const record = await service.create({ ...req.body });
            return sendResponse(res, { success: true, message: 'College type created successfully.', data: record, statusCode: 201 });
        } catch (error) { next(error); }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            await service.update(id, { ...req.body });
            return sendResponse(res, { success: true, message: 'College type updated successfully.' });
        } catch (error) { next(error); }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await service.delete(id);
            return sendResponse(res, { success: true, message: 'College type deleted successfully.' });
        } catch (error) { next(error); }
    }

    async massDelete(req, res, next) {
        try {
            const { ids } = req.body;
            if (!ids || !Array.isArray(ids) || ids.length === 0) {
                throw new ValidationError('ids array is required.');
            }
            const result = await service.massDelete(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.deletedCount} college types deleted successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async getOptions(req, res, next) {
        try {
            const data = await service.getOptions();
            return sendResponse(res, { success: true, message: 'College type options fetched successfully', data });
        } catch (error) { next(error); }
    }
}

module.exports = new CollegeTypeController();
