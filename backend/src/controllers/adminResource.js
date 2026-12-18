'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const adminResourceService = require('../services/adminResource');
const Helper = require('../helpers/data');

class AdminResourceController {
    async getResources(req, res, next) {
        try {
            const resources = await adminResourceService.getActiveResources();
            return sendResponse(res, {
                success: true,
                message: 'Admin resources fetched successfully',
                data: resources
            });
        } catch (error) {
            next(error);
        }
    }

    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await adminResourceService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'resource_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Admin resources fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getOptions(req, res, next) {
        try {
            const [parentOptions, statusOptions] = await Promise.all([
                adminResourceService.getParentResourceOptions(),
                Helper.getColumnOptions('is_active')
            ]);
            return sendResponse(res, {
                success: true,
                message: 'Options fetched successfully',
                data: { parentOptions, statusOptions }
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const resource = await adminResourceService.getById(id);
            if (!resource) throw new ValidationError('Resource not found.');
            return sendResponse(res, {
                success: true,
                message: 'Resource fetched successfully',
                data: resource
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const bodyData = { ...req.body };
            if ('parent_resource_id' in bodyData) {
                bodyData.parent_resource_id = bodyData.parent_resource_id !== '' && bodyData.parent_resource_id !== null
                    ? parseInt(bodyData.parent_resource_id)
                    : null;
            }
            
            const resource = await adminResourceService.create(bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Resource created successfully.',
                data: resource,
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
            if ('parent_resource_id' in bodyData) {
                bodyData.parent_resource_id = bodyData.parent_resource_id !== '' && bodyData.parent_resource_id !== null
                    ? parseInt(bodyData.parent_resource_id)
                    : null;
            }
            
            await adminResourceService.update(id, bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Resource updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await adminResourceService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Resource deleted successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async updateStatus(req, res, next) {
        try {
            const { ids, status } = req.body;
            if (!ids || !Array.isArray(ids)) throw new ValidationError('ids array is required.');
            if (status === undefined || status === null) throw new ValidationError('status is required.');
            
            await adminResourceService.updateStatus(ids, parseInt(status));
            return sendResponse(res, {
                success: true,
                message: 'Resource statuses updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async sync(req, res, next) {
        try {
            const result = await adminResourceService.sync();
            let msg = 'Synchronization complete. Database is already up to date.';
            if (result.inserted > 0 || result.deleted > 0) {
                const parts = [];
                if (result.inserted > 0) parts.push(`added ${result.inserted} new routes`);
                if (result.deleted > 0) parts.push(`removed ${result.deleted} obsolete routes`);
                msg = `Synchronization complete. Successfully ${parts.join(' and ')}.`;
            }
            return sendResponse(res, {
                success: true,
                message: msg,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AdminResourceController();
