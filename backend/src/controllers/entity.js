const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const entityService = require('../services/entity');
const Helper        = require('../helpers/data');

class EntityController {
    async getOptions(req, res, next) {
        try {
            const data = await entityService.getOptions();
            return sendResponse(res, { success: true, message: 'Options fetched successfully', data });
        } catch (error) { next(error); }
    }

    async getEntities(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await entityService.get({
                filters:  req.body,
                page:     parseInt(page)  || 1,
                limit:    parseInt(limit) || 10,
                sort_by:  sort_by  || 'entity_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, { success: true, message: 'Entities fetched successfully', data });
        } catch (error) { next(error); }
    }

    async getEntity(req, res, next) {
        try {
            const { id } = req.params;
            const entity = await entityService.getEntityById(id);
            if (!entity) throw new ValidationError('Entity not found.');
            return sendResponse(res, {
                success: true,
                message: 'Entity fetched successfully',
                data: { entity, statusOptions: Helper.getStatusOptions() },
            });
        } catch (error) { next(error); }
    }

    async createEntity(req, res, next) {
        try {
            const data = { ...req.body };
            if (await entityService.getEntityByCode(data.entity_code))
                throw new ValidationError('Entity with this code already exists.');
            const record = await entityService.create(data);
            return sendResponse(res, { success: true, message: 'Entity created successfully.', data: record, statusCode: 201 });
        } catch (error) { next(error); }
    }

    async updateEntity(req, res, next) {
        try {
            const { id } = req.params;
            const entity = await entityService.getEntityById(id);
            if (!entity) throw new ValidationError('Entity not found.');

            const data = { ...req.body };
            if (data.entity_code && data.entity_code !== entity.entity_code) {
                if (await entityService.getEntityByCode(data.entity_code))
                    throw new ValidationError('Entity with this code already exists.');
            }
            await entityService.update(id, data);
            return sendResponse(res, { success: true, message: 'Entity updated successfully.' });
        } catch (error) { next(error); }
    }

    async deleteEntity(req, res, next) {
        try {
            const { id } = req.params;
            const entity = await entityService.getEntityById(id);
            if (!entity) throw new ValidationError('Entity not found.');
            await entityService.delete(id);
            return sendResponse(res, { success: true, message: 'Entity deleted successfully.' });
        } catch (error) { next(error); }
    }
}

module.exports = new EntityController();
