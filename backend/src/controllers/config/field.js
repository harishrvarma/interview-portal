'use strict';

const { sendResponse } = require('../../helpers/response');
const service = require('../../services/config/field');

class ConfigFieldController {
    async create(req, res, next) {
        try {
            const field = await service.create(req.body);
            return sendResponse(res, {
                success: true,
                message: 'Config field created successfully.',
                data: field
            });
        } catch (error) {
            next(error);
        }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            const field = await service.update(id, req.body);
            return sendResponse(res, {
                success: true,
                message: 'Config field updated successfully.',
                data: field
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await service.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Config field deleted successfully.'
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new ConfigFieldController();
