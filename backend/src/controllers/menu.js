'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const menuService = require('../services/menu');
const Helper = require('../helpers/data');

class MenuController {
    async getMenus(req, res, next) {
        try {
            const menus = await menuService.getActiveMenus();
            return sendResponse(res, {
                success: true,
                message: 'Menus fetched successfully',
                data: menus
            });
        } catch (error) {
            next(error);
        }
    }

    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await menuService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'menu_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Menus fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getOptions(req, res, next) {
        try {
            const [parentOptions, typeOptions, statusOptions] = await Promise.all([
                menuService.getParentMenuOptions(),
                Helper.getColumnOptions('menu_type'),
                Helper.getColumnOptions('is_active')
            ]);
            return sendResponse(res, {
                success: true,
                message: 'Options fetched successfully',
                data: { parentOptions, typeOptions, statusOptions }
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const menu = await menuService.getById(id);
            if (!menu) throw new ValidationError('Menu not found.');
            return sendResponse(res, {
                success: true,
                message: 'Menu fetched successfully',
                data: menu
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const bodyData = { ...req.body };
            if ('parent_id' in bodyData) bodyData.parent_id = bodyData.parent_id !== '' && bodyData.parent_id !== null ? parseInt(bodyData.parent_id) : null;
            
            const menu = await menuService.create(bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Menu created successfully.',
                data: menu,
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
            if ('parent_id' in bodyData) bodyData.parent_id = bodyData.parent_id !== '' && bodyData.parent_id !== null ? parseInt(bodyData.parent_id) : null;
            
            await menuService.update(id, bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Menu updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await menuService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Menu deleted successfully.'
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
            
            await menuService.updateStatus(ids, parseInt(status));
            return sendResponse(res, {
                success: true,
                message: 'Menu statuses updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new MenuController();
