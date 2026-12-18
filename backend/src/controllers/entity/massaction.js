'use strict';

const { sendResponse }    = require('../../helpers/response');
const { ValidationError } = require('../../utils/errors');
const Helper              = require('../../helpers/data');
const massactionService   = require('../../services/entity/massaction');

class EntityMassactionController {

    // ── Form options ──────────────────────────────────────────
    async getOptions(req, res, next) {
        try {
            const data = await massactionService.getOptions();
            return sendResponse(res, { success: true, message: 'Options fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Get by PK for form (with tabs support) ────────────────
    async getByIdForTab(req, res, next) {
        try {
            const { id, tab } = req.query;
            if (!id) throw new ValidationError('Massaction ID is required.');

            const massactionId = parseInt(await Helper.decryptValue(id));
            if (isNaN(massactionId)) throw new ValidationError('Invalid massaction id.');

            const data = await massactionService.getByIdForTab(massactionId, tab || 'massaction_info');
            if (!data) throw new ValidationError('Massaction not found.');

            return sendResponse(res, { success: true, message: 'Massaction fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Grid list ─────────────────────────────────────────────
    async list(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir, eid } = req.query;

            let entity_id = null;
            if (eid) {
                entity_id = parseInt(await Helper.decryptValue(eid));
                if (isNaN(entity_id)) throw new ValidationError('Invalid entity id.');
            }

            const data = await massactionService.list({
                filters:   { ...req.body, ...(entity_id ? { entity_id } : {}) },
                page:      parseInt(page)  || 1,
                limit:     parseInt(limit) || 10,
                sort_by:   sort_by  || 'massaction_id',
                sort_dir:  sort_dir || 'DESC',
            });

            return sendResponse(res, { success: true, message: 'Massactions fetched successfully', data });
        } catch (error) { next(error); }
    }

    // ── Create ────────────────────────────────────────────────
    async create(req, res, next) {
        try {
            const { entity_id, action_code } = req.body;

            if (await massactionService.actionCodeExists(entity_id, action_code))
                throw new ValidationError('Massaction with this action code already exists for the selected entity.');

            const record = await massactionService.create(req.body);
            return sendResponse(res, { success: true, message: 'Massaction created successfully.', data: record, statusCode: 201 });
        } catch (error) { next(error); }
    }

    // ── Update ────────────────────────────────────────────────
    async update(req, res, next) {
        try {
            const { id } = req.query;
            if (!id) throw new ValidationError('Massaction ID is required.');

            const massactionId = parseInt(await Helper.decryptValue(id));
            if (isNaN(massactionId)) throw new ValidationError('Invalid massaction id.');

            const massaction = await massactionService.getById(massactionId);
            if (!massaction) throw new ValidationError('Massaction not found.');

            const { entity_id, action_code } = req.body;
            if (entity_id && action_code) {
                if (await massactionService.actionCodeExists(entity_id, action_code, massactionId))
                    throw new ValidationError('Massaction with this action code already exists for the selected entity.');
            }

            await massactionService.update(massactionId, req.body);
            return sendResponse(res, { success: true, message: 'Massaction updated successfully.' });
        } catch (error) { next(error); }
    }

    // ── Delete ────────────────────────────────────────────────
    async delete(req, res, next) {
        try {
            const { id } = req.params;
            if (!id) throw new ValidationError('Massaction ID is required.');

            const massactionId = parseInt(await Helper.decryptValue(id));
            if (isNaN(massactionId)) throw new ValidationError('Invalid massaction id.');

            const massaction = await massactionService.getById(massactionId);
            if (!massaction) throw new ValidationError('Massaction not found.');

            await massactionService.delete(massactionId);
            return sendResponse(res, { success: true, message: 'Massaction deleted successfully.' });
        } catch (error) { next(error); }
    }
}

module.exports = new EntityMassactionController();
