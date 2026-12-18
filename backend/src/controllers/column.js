const { sendResponse }    = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const Helper              = require('../helpers/data');
const columnService       = require('../services/column');

class ColumnController {

    // ── Form options ──────────────────────────────────────────
    async getOptions(req, res, next) {
        try {
            const data = await columnService.getFormOptions();
            return sendResponse(res, { success: true, message: 'Options fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Grid list ─────────────────────────────────────────────
    async getColumns(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const { column_code, column_label, filter_component, description, column_type, entity_name, entity_id, is_visible, is_default_checked } = req.body;

            const filters = {};
            if (column_code)                      filters.column_code      = column_code;
            if (column_label)                     filters.column_label     = column_label;
            if (filter_component)                 filters.filter_component = filter_component;
            if (description)                      filters.description      = description;
            if (column_type)                      filters.column_type      = column_type;
            if (entity_name)                      filters.entity_id        = entity_name;
            if (entity_id)                        filters.entity_id        = entity_id;
            if (is_visible         !== undefined) filters.is_visible         = is_visible;
            if (is_default_checked !== undefined) filters.is_default_checked = is_default_checked;

            const data = await columnService.get({
                filters,
                page:     parseInt(page)  || 1,
                limit:    parseInt(limit) || 10,
                sort_by:  sort_by  || 'column_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, { success: true, message: 'Columns fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Single column+mapping for edit ───────────────────────
    async getColumn(req, res, next) {
        try {
            const { cid, eid } = req.query;
            if (!cid || !eid) throw new ValidationError('Column ID and Entity ID are required.');

            const decryptedColumnId = parseInt(await Helper.decryptValue(cid));
            const decryptedEntityId = parseInt(await Helper.decryptValue(eid));
            if (isNaN(decryptedColumnId) || isNaN(decryptedEntityId))
                throw new ValidationError('Invalid id.');

            const data = await columnService.getColumnWithMapping(decryptedColumnId, decryptedEntityId);
            if (!data.column) throw new ValidationError('Column not found.');

            return sendResponse(res, { success: true, message: 'Column fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Create ────────────────────────────────────────────────
    async createColumn(req, res, next) {
        try {
            const { entity_ids, is_visible, is_default_checked, position, ...columnData } = req.body;

            if (await columnService.getColumnByCode(columnData.column_code))
                throw new ValidationError('Column with this code already exists.');

            const mappingData = {
                is_visible:         is_visible         !== undefined ? parseInt(is_visible)         : 1,
                is_default_checked: is_default_checked !== undefined ? parseInt(is_default_checked) : 1,
                position:           position           !== undefined ? parseFloat(position)         : 0.00,
            };

            await columnService.create(columnData, entity_ids, mappingData);
            return sendResponse(res, { success: true, message: 'Column created successfully.', statusCode: 201 });
        } catch (error) { next(error); }
    }

    // ── Update ────────────────────────────────────────────────
    async updateColumn(req, res, next) {
        try {
            const { cid, eid } = req.query;
            if (!cid || !eid) throw new ValidationError('Column ID and Entity ID are required.');

            const decryptedColumnId = parseInt(await Helper.decryptValue(cid));
            const decryptedEntityId = parseInt(await Helper.decryptValue(eid));
            if (isNaN(decryptedColumnId) || isNaN(decryptedEntityId))
                throw new ValidationError('Invalid id.');

            const column = await columnService.getColumnById(decryptedColumnId);
            if (!column) throw new ValidationError('Column not found.');

            const { is_visible, is_default_checked, position, ...columnData } = req.body;
            delete columnData.column_code;
            delete columnData.entity_name;

            const mappingData = {
                is_visible:         is_visible         !== undefined ? parseInt(is_visible)         : undefined,
                is_default_checked: is_default_checked !== undefined ? parseInt(is_default_checked) : undefined,
                position:           position           !== undefined ? parseFloat(position)         : 0.00,
            };

            await columnService.update(decryptedColumnId, columnData, decryptedEntityId, mappingData);
            return sendResponse(res, { success: true, message: 'Column updated successfully.' });
        } catch (error) { next(error); }
    }
}

module.exports = new ColumnController();
