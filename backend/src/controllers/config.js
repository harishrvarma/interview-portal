'use strict';

const { sendResponse } = require('../helpers/response');
const service = require('../services/config');

class ConfigController {
    async getHierarchy(req, res, next) {
        try {
            const data = await service.getHierarchy();
            return sendResponse(res, {
                success: true,
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getLinkSections(req, res, next) {
        try {
            const { id } = req.params; // decrypted by decryptId middleware
            const data = await service.getLinkSections(id);
            return sendResponse(res, {
                success: true,
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const record = await service.create(req.body);
            return sendResponse(res, {
                success: true,
                message: 'Config created successfully.',
                data: record
            });
        } catch (error) {
            next(error);
        }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            const record = await service.update(id, req.body);
            return sendResponse(res, {
                success: true,
                message: 'Config updated successfully.',
                data: record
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
                message: 'Config deleted successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async saveSettings(req, res, next) {
        try {
            const { fields } = req.body;
            if (!fields || !Array.isArray(fields)) {
                const { ValidationError } = require('../utils/errors');
                throw new ValidationError('fields array is required.');
            }
            await service.saveSettings(fields);
            return sendResponse(res, {
                success: true,
                message: 'Settings saved successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async getCompilerSettings(req, res, next) {
        try {
            const data = await service.getSettingsBySectionKey('judge0_integration');
            return sendResponse(res, {
                success: true,
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getConfigValueByKey(req, res, next) {
        try {
            const { key } = req.params;
            const data = await service.getConfigByKey(key);
            return sendResponse(res, {
                success: true,
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getConfigFieldDetails(req, res, next) {
        try {
            const { key } = req.params;
            const data = await service.getConfigFieldWithOptions(key);
            return sendResponse(res, {
                success: true,
                data
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new ConfigController();
