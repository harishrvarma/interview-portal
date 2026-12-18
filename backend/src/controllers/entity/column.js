'use strict';

const { sendResponse }    = require('../../helpers/response');
const { ValidationError } = require('../../utils/errors');
const Helper              = require('../../helpers/data');
const columnService       = require('../../services/entity/column');
const columnDependencyService = require('../../services/entity/columnDependency');

class EntityColumnController {

    // ── Form options ──────────────────────────────────────────
    async getOptions(req, res, next) {
        try {
            let entity_id = null;
            if (req.query.eid) {
                entity_id = parseInt(await Helper.decryptValue(req.query.eid));
                if (isNaN(entity_id)) entity_id = null;
            }
            const data = await columnService.getFormOptions(entity_id);
            return sendResponse(res, { success: true, message: 'Options fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Grid list ─────────────────────────────────────────────
    async getColumns(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir, eid } = req.query;

            let entity_id = null;
            if (eid) {
                entity_id = parseInt(await Helper.decryptValue(eid));
                if (isNaN(entity_id)) throw new ValidationError('Invalid entity id.');
            }

            const data = await columnService.get({
                entity_id,
                filters:  req.body,
                page:     parseInt(page)  || 1,
                limit:    parseInt(limit) || 10,
                sort_by:  sort_by  || 'column_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, { success: true, message: 'Columns fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Single column for edit ────────────────────────────────
    async getColumn(req, res, next) {
        try {
            const { cid } = req.query;
            if (!cid) throw new ValidationError('Column ID is required.');

            const columnId = parseInt(await Helper.decryptValue(cid));
            if (isNaN(columnId)) throw new ValidationError('Invalid column id.');

            const data = await columnService.getColumnById(columnId);
            if (!data) throw new ValidationError('Column not found.');

            const formOptions = await columnService.getFormOptions(data.entity_id);
            return sendResponse(res, { success: true, message: 'Column fetched successfully', data: { column: data, ...formOptions } });
        } catch (error) { next(error); }
    }

    // ── Create ────────────────────────────────────────────────
    async createColumn(req, res, next) {
        try {
            const { entity_id, code, name, ...rest } = req.body;

            if (await columnService.getColumnByCode(entity_id, code))
                throw new ValidationError('Column with this code already exists for the selected entity.');

            const record = await columnService.create({ entity_id: parseInt(entity_id), code, name, ...rest });
            return sendResponse(res, { success: true, message: 'Column created successfully.', data: record, statusCode: 201 });
        } catch (error) { next(error); }
    }

    // ── Update ────────────────────────────────────────────────
    async updateColumn(req, res, next) {
        try {
            const { cid } = req.query;
            if (!cid) throw new ValidationError('Column ID is required.');

            const columnId = parseInt(await Helper.decryptValue(cid));
            if (isNaN(columnId)) throw new ValidationError('Invalid column id.');

            const column = await columnService.getColumnById(columnId);
            if (!column) throw new ValidationError('Column not found.');

            const { entity_id, code } = req.body;
            if (entity_id && code) {
                if (await columnService.getColumnByCode(entity_id, code, columnId))
                    throw new ValidationError('Column with this code already exists for the selected entity.');
            }

            await columnService.update(columnId, req.body);
            return sendResponse(res, { success: true, message: 'Column updated successfully.' });
        } catch (error) { next(error); }
    }

    // ── Update multiple column positions ──────────────────────
    async updatePositions(req, res, next) {
        try {
            const { entity_id, positions } = req.body;

            let numericEntityId;
            if (/^\d+$/.test(String(entity_id))) {
                numericEntityId = parseInt(entity_id);
            } else {
                numericEntityId = parseInt(await Helper.decryptValue(entity_id));
                if (isNaN(numericEntityId)) throw new ValidationError('Invalid entity id.');
            }

            await columnService.updatePositions(numericEntityId, positions);
            return sendResponse(res, { success: true, message: 'Column positions updated successfully.' });
        } catch (error) { next(error); }
    }

    // ── Delete ────────────────────────────────────────────────
    async deleteColumn(req, res, next) {
        try {
            const { id } = req.params;
            const columnId = parseInt(await Helper.decryptValue(id));
            if (isNaN(columnId)) throw new ValidationError('Invalid column id.');

            const column = await columnService.getColumnById(columnId);
            if (!column) throw new ValidationError('Column not found.');

            await columnService.delete(columnId);
            return sendResponse(res, { success: true, message: 'Column deleted successfully.' });
        } catch (error) { next(error); }
    }

    // ── Dependency info ────────────────────────────────────────
    async getDependencyInfo(req, res, next) {
        try {
            const { ids } = req.query;
            if (!ids) throw new ValidationError('Selected column IDs are required.');
            const selectedIds = ids.split(',');
            const data = await columnDependencyService.getDependencyInfo(selectedIds);
            return sendResponse(res, { success: true, message: 'Dependency info fetched successfully.', data });
        } catch (error) { next(error); }
    }

    // ── Save dependencies ──────────────────────────────────────
    async saveDependencies(req, res, next) {
        try {
            const { dependencies } = req.body;
            await columnDependencyService.saveDependencies(dependencies);
            return sendResponse(res, { success: true, message: 'Column dependencies updated successfully.' });
        } catch (error) { next(error); }
    }
}

module.exports = new EntityColumnController();
