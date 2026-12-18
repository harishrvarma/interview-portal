'use strict';

const { sendResponse }    = require('../../helpers/response');
const { ValidationError } = require('../../utils/errors');
const Helper              = require('../../helpers/data');
const tableFieldService   = require('../../services/table/field');

class TableFieldController {

    // ── Form options ──────────────────────────────────────────
    async getOptions(req, res, next) {
        try {
            const { ref_code } = req.query;
            if (ref_code) {
                const data = await tableFieldService.getFieldOptionsByRefCode(ref_code);
                return sendResponse(res, { success: true, message: 'Options fetched successfully', data });
            }
            const data = await tableFieldService.getFormOptions();
            return sendResponse(res, { success: true, message: 'Options fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Get columns of table ──────────────────────────────────
    async getTableColumns(req, res, next) {
        try {
            const { table_name } = req.query;
            if (!table_name) throw new ValidationError('Table name is required.');

            const data = await tableFieldService.getTableColumns(table_name);
            return sendResponse(res, { success: true, message: 'Columns fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Grid list ─────────────────────────────────────────────
    async getTableFields(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;

            const data = await tableFieldService.get({
                filters:  req.body,
                page:     parseInt(page)  || 1,
                limit:    parseInt(limit) || 10,
                sort_by:  sort_by  || 'field_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, { success: true, message: 'Table Fields fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Single table field for edit ───────────────────────────
    async getTableField(req, res, next) {
        try {
            const { fid, tab } = req.query;
            if (!fid) throw new ValidationError('Field ID is required.');

            const fieldId = parseInt(await Helper.decryptValue(fid));
            if (isNaN(fieldId)) throw new ValidationError('Invalid field id.');

            const currentTab = tab || 'field_info';

            if (currentTab === 'field_options') {
                const options = await tableFieldService.getTableFieldById(fieldId, 'field_options');
                return sendResponse(res, { success: true, message: 'Options fetched successfully', data: { options } });
            }

            const field = await tableFieldService.getTableFieldById(fieldId, 'field_info');
            if (!field) throw new ValidationError('Field not found.');

            const formOptions = await tableFieldService.getFormOptions();
            return sendResponse(res, { success: true, message: 'Field fetched successfully', data: { field, ...formOptions } });
        } catch (error) { next(error); }
    }

    // ── Create ────────────────────────────────────────────────
    async createTableField(req, res, next) {
        try {
            const record = await tableFieldService.create(req.body);
            return sendResponse(res, { success: true, message: 'Table Field created successfully.', data: record, statusCode: 201 });
        } catch (error) { next(error); }
    }

    // ── Update ────────────────────────────────────────────────
    async updateTableField(req, res, next) {
        try {
            const { fid } = req.query;
            if (!fid) throw new ValidationError('Field ID is required.');

            const fieldId = parseInt(await Helper.decryptValue(fid));
            if (isNaN(fieldId)) throw new ValidationError('Invalid field id.');

            const field = await tableFieldService.getTableFieldById(fieldId);
            if (!field) throw new ValidationError('Field not found.');

            await tableFieldService.update(fieldId, req.body);
            return sendResponse(res, { success: true, message: 'Table Field updated successfully.' });
        } catch (error) { next(error); }
    }

    // ── Delete ────────────────────────────────────────────────
    async deleteTableField(req, res, next) {
        try {
            const { id } = req.params;
            const fieldId = parseInt(await Helper.decryptValue(id));
            if (isNaN(fieldId)) throw new ValidationError('Invalid field id.');

            const field = await tableFieldService.getTableFieldById(fieldId);
            if (!field) throw new ValidationError('Field not found.');

            await tableFieldService.delete(fieldId);
            return sendResponse(res, { success: true, message: 'Table Field deleted successfully.' });
        } catch (error) { next(error); }
    }
}

module.exports = new TableFieldController();
