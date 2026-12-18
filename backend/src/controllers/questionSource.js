'use strict';

const { sendResponse } = require('../helpers/response');
const Helper = require('../helpers/data');
const questionSourceService = require('../services/questionSource');

class QuestionSourceController {
    async resolveId(paramId) {
        if (!paramId) return paramId;
        try {
            const dec = await Helper.decryptValue(paramId);
            return dec || paramId;
        } catch (e) {
            return paramId;
        }
    }

    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await questionSourceService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'source_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Question sources fetched successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getOptions(req, res, next) {
        try {
            const data = await questionSourceService.getDropdownOptions();
            return sendResponse(res, {
                success: true,
                message: 'Question source options fetched successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getById(req, res, next) {
        try {
            const id = await this.resolveId(req.params.id);
            const data = await questionSourceService.getById(id);
            return sendResponse(res, {
                success: true,
                message: 'Question source details fetched successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const data = await questionSourceService.create(req.body);
            return sendResponse(res, {
                success: true,
                message: 'Question source created successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async update(req, res, next) {
        try {
            const id = await this.resolveId(req.params.id);
            const data = await questionSourceService.update(id, req.body);
            return sendResponse(res, {
                success: true,
                message: 'Question source updated successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const id = await this.resolveId(req.params.id);
            await questionSourceService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Question source deleted successfully.'
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new QuestionSourceController();
