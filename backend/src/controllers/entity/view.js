'use strict';

const { sendResponse }    = require('../../helpers/response');
const { ValidationError } = require('../../utils/errors');
const viewService         = require('../../services/entity/view');
const {
    updateEntityViewInfoSchema,
    updateEntityViewTabsSchema,
    updateEntityViewSchema,
} = require('../../validators/entity/view');

class EntityViewController {

    // ── Config fetch (used by EntityFormTabs) ─────────────────
    async getView(req, res, next) {
        try {
            const { entity_code, view_code } = req.query;
            const view = await viewService.getView(entity_code, view_code);
            if (!view) throw new ValidationError(`View "${view_code}" not found for entity "${entity_code}".`);
            return sendResponse(res, { success: true, message: 'View config fetched.', data: view });
        } catch (err) { next(err); }
    }

    // ── Form options ──────────────────────────────────────────
    async getOptions(req, res, next) {
        try {
            const data = await viewService.getOptions();
            return sendResponse(res, { success: true, message: 'Options fetched.', data });
        } catch (err) { next(err); }
    }

    // ── Grid list ─────────────────────────────────────────────
    async list(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await viewService.list({
                filters:  req.body,
                page:     parseInt(page)  || 1,
                limit:    parseInt(limit) || 10,
                sort_by:  sort_by  || 'view_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, { success: true, message: 'Entity views fetched.', data });
        } catch (err) { next(err); }
    }

    // ── Single for edit — tab-aware: pass ?tab=tab_code ───────
    async getOne(req, res, next) {
        try {
            const { id }  = req.params;
            const { tab } = req.query;
            if (!tab) throw new ValidationError('tab parameter is required.');
            const result = await viewService.getByIdForTab(id, tab);
            if (!result) throw new ValidationError('Entity view not found.');
            return sendResponse(res, { success: true, message: 'Entity view fetched.', data: result });
        } catch (err) { next(err); }
    }

    // ── Create ────────────────────────────────────────────────
    async create(req, res, next) {
        try {
            const { entity_id, view_code, label, render_mode, position, is_active, tabs } = req.body;

            if (await viewService.viewCodeExists(entity_id, view_code.trim()))
                throw new ValidationError('View code already exists for this entity.');

            const view = await viewService.create({
                entity_id,
                view_code:   view_code.trim(),
                label:       label.trim(),
                render_mode: render_mode || 'page',
                position:    position  || 0,
                is_active:   is_active != null ? is_active : 1,
                tabs,
            });
            return sendResponse(res, { success: true, message: 'Entity view created successfully.', statusCode: 201, data: view });
        } catch (err) { next(err); }
    }

    // ── Update — tab-aware ────────────────────────────────────
    // Body contains either info fields OR tabs array depending on active tab.
    // We detect which and validate + update accordingly.
    async update(req, res, next) {
        try {
            const { id } = req.params;
            const existing = await viewService.getById(id);
            if (!existing) throw new ValidationError('Entity view not found.');

            const hasInfo = req.body.entity_id != null || req.body.view_code != null;
            const hasTabs = Array.isArray(req.body.tabs);

            // Pick the right schema based on what was submitted
            let schema;
            if (hasInfo && hasTabs) schema = updateEntityViewSchema;
            else if (hasInfo)       schema = updateEntityViewInfoSchema;
            else if (hasTabs)       schema = updateEntityViewTabsSchema;
            else throw new ValidationError('No valid fields provided for update.');

            const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true, convert: true });
            if (error) {
                const details = error.details.map(d => ({ field: d.path.join('.'), message: d.message.replace(/['"]/g, '') }));
                return res.status(400).json({ success: false, statusCode: 400, error: { name: 'ValidationError', message: 'Request validation failed', details } });
            }

            // Duplicate view_code check only when info fields are being updated
            if (value.view_code) {
                if (await viewService.viewCodeExists(value.entity_id, value.view_code.trim(), id))
                    throw new ValidationError('View code already exists for this entity.');
            }

            await viewService.update(id, {
                ...(value.entity_id  != null && { entity_id:   value.entity_id }),
                ...(value.view_code  != null && { view_code:   value.view_code.trim() }),
                ...(value.label      != null && { label:       value.label.trim() }),
                ...(value.render_mode           && { render_mode: value.render_mode }),
                ...(value.position != null    && { position:  value.position }),
                ...(value.is_active  != null    && { is_active:   value.is_active }),
                ...(value.tabs                  && { tabs:        value.tabs }),
            });

            return sendResponse(res, { success: true, message: 'Entity view updated successfully.' });
        } catch (err) { next(err); }
    }

    // ── Delete ────────────────────────────────────────────────
    async remove(req, res, next) {
        try {
            const { id } = req.params;
            const existing = await viewService.getById(id);
            if (!existing) throw new ValidationError('Entity view not found.');
            await viewService.delete(id);
            return sendResponse(res, { success: true, message: 'Entity view deleted successfully.' });
        } catch (err) { next(err); }
    }
}

module.exports = new EntityViewController();
