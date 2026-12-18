'use strict';

const { Op }                                                          = require('sequelize');
const { Entity, EntityMassaction, EntityMassactionField, EntityMassactionFieldOption } = require('../../models');
const coreService                                                     = require('../core');
const Helper                                                          = require('../../helpers/data');

class EntityMassactionService {

    // ── Form options ──────────────────────────────────────────
    async getOptions() {
        return {
            entityOptions:        await Helper.getColumnOptions('entity_id'),
            methodOptions:        await Helper.getColumnOptions('method'),
            selectionTypeOptions: await Helper.getColumnOptions('selection_type'),
            onSuccessOptions:     await Helper.getColumnOptions('on_success'),
            statusOptions:        Helper.getStatusOptions(),
            fieldTypeOptions:     await Helper.getColumnOptions('field_type'),
            optionsSourceOptions: await Helper.getColumnOptions('options_source'),
        };
    }

    // ── Get by PK ─────────────────────────────────────────────
    async getById(id) {
        return EntityMassaction.findByPk(id, {
            include: [{
                model: EntityMassactionField,
                as: 'fields',
                include: [{ model: EntityMassactionFieldOption, as: 'options', order: [['position', 'ASC']] }],
            }],
        });
    }

    // ── Get by PK for edit — tab-aware ────────────────────────
    async getByIdForTab(id, tab) {
        const massaction = await this.getById(id);
        if (!massaction) return null;

        const data = { massaction };

        data.fieldTypeOptions     = await Helper.getColumnOptions('field_type');
        data.optionsSourceOptions = await Helper.getColumnOptions('options_source');

        switch (tab) {
            case 'massaction_info':
                data.entityOptions        = await Helper.getColumnOptions('entity_id');
                data.methodOptions        = await Helper.getColumnOptions('method');
                data.selectionTypeOptions = await Helper.getColumnOptions('selection_type');
                data.onSuccessOptions     = await Helper.getColumnOptions('on_success');
                data.statusOptions        = Helper.getStatusOptions();
                break;
        }

        return data;
    }

    // ── Duplicate action_code check ───────────────────────────
    async actionCodeExists(entityId, actionCode, excludeId = null) {
        const where = { entity_id: entityId, action_code: actionCode };
        if (excludeId) where.massaction_id = { [Op.ne]: excludeId };
        return !!(await EntityMassaction.findOne({ where }));
    }

    // ── Create ────────────────────────────────────────────────
    async create({ entity_id, action_code, label, api_endpoint, method, selection_type, on_success, on_success_config, position, is_active, fields }) {
        const massaction = await EntityMassaction.create({
            entity_id, action_code, label, api_endpoint, method,
            selection_type, on_success, on_success_config, position, is_active,
        });

        if (fields?.length) {
            await this._upsertFields(massaction.massaction_id, fields);
        }

        return massaction;
    }

    // ── Update ────────────────────────────────────────────────
    async update(id, { entity_id, action_code, label, api_endpoint, method, selection_type, on_success, on_success_config, position, is_active, fields }) {
        const updateData = {};
        if (entity_id        != null) updateData.entity_id        = entity_id;
        if (action_code      != null) updateData.action_code      = action_code;
        if (label            != null) updateData.label            = label;
        if (api_endpoint     != null) updateData.api_endpoint     = api_endpoint;
        if (method           != null) updateData.method           = method;
        if (selection_type   != null) updateData.selection_type   = selection_type;
        if (on_success       != null) updateData.on_success       = on_success;
        if (on_success_config !== undefined) updateData.on_success_config = on_success_config;
        if (position         != null) updateData.position         = position;
        if (is_active        != null) updateData.is_active        = is_active;

        if (Object.keys(updateData).length) {
            await EntityMassaction.update(updateData, { where: { massaction_id: id } });
        }

        if (fields !== undefined) {
            await this._upsertFields(id, fields);
        }
    }

    // ── Delete ────────────────────────────────────────────────
    async delete(id) {
        return EntityMassaction.destroy({ where: { massaction_id: id } });
    }

    // ── Grid list ─────────────────────────────────────────────
    async list({ filters = {}, page = 1, limit = 10, sort_by = 'massaction_id', sort_dir = 'DESC' }) {
        const maWhere    = {};
        const fieldWhere = {};
        const optWhere   = {};

        // ── Massaction-level filters ─────────────────────────────────
        coreService.applyFilters(maWhere, [
            { type: 'number_range', column: 'massaction_id',  value: filters.massaction_id },
            { type: 'multiselect',  column: 'entity_id',      value: filters.entity_name,  cast: 'int' },
            { type: 'text',         column: 'action_code',    value: filters.action_code },
            { type: 'text',         column: 'label',          value: filters.label },
            { type: 'text',         column: 'api_endpoint',   value: filters.api_endpoint },
            { type: 'multiselect',  column: 'method',         value: filters.method },
            { type: 'multiselect',  column: 'selection_type', value: filters.selection_type },
            { type: 'multiselect',  column: 'on_success',     value: filters.on_success },
            { type: 'number_range', column: 'position',       value: filters.position },
            { type: 'multiselect',  column: 'is_active',      value: filters.is_active },
        ]);

        // ── Field-level filters ──────────────────────────────────────
        coreService.applyFilters(fieldWhere, [
            { type: 'text',        column: 'field_name',     value: filters.field_name },
            { type: 'text',        column: 'label',          value: filters.field_label },
            { type: 'multiselect', column: 'field_type',     value: filters.field_type },
            { type: 'multiselect', column: 'is_required',    value: filters.is_required },
            { type: 'multiselect', column: 'source_type', value: filters.source_type },
        ]);

        // ── Option-level filters ─────────────────────────────────────
        coreService.applyFilters(optWhere, [
            { type: 'text', column: 'option_label', value: filters.option_label },
            { type: 'text', column: 'option_value', value: filters.option_value },
        ]);

        const hasFieldFilters = Object.keys(fieldWhere).length > 0;
        const hasOptFilters   = Object.keys(optWhere).length > 0;

        const ALLOWED  = ['massaction_id', 'entity_id', 'action_code', 'label', 'api_endpoint', 'method', 'selection_type', 'on_success', 'position', 'is_active'];
        const orderBy  = ALLOWED.includes(sort_by) ? sort_by : 'massaction_id';
        const orderDir = (sort_dir || 'DESC').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

        // ── Step 1: find matching massaction_ids with all filters ───────────
        const fieldInclude = (hasFieldFilters || hasOptFilters) ? [{
            model:      EntityMassactionField,
            as:         'fields',
            attributes: [],
            required:   true,
            where:      hasFieldFilters ? fieldWhere : undefined,
            include:    hasOptFilters ? [{
                model:      EntityMassactionFieldOption,
                as:         'options',
                attributes: [],
                required:   true,
                where:      optWhere,
            }] : [],
        }] : [];

        const matchingRows = await EntityMassaction.findAll({
            attributes: ['massaction_id'],
            where:      maWhere,
            include:    fieldInclude,
            order:      [[orderBy, orderDir]],
            subQuery:   false,
            logging: console.log,
        });

        const matchingIds = [...new Set(matchingRows.map(r => r.massaction_id))];
        const total       = matchingIds.length;

        if (total === 0) {
            return {
                grid_rows:  [],
                pagination: { current_page: page, items_per_page: limit, total_items: 0, total_pages: 0 },
            };
        }

        // ── Step 2: paginate and load full data for matching ids ─────────
        const pagedIds = matchingIds.slice((page - 1) * limit, page * limit);

        const rows = await EntityMassaction.findAll({
            where:   { massaction_id: { [Op.in]: pagedIds } },
            include: [
                { model: Entity, as: 'entity', attributes: ['entity_name'] },
                {
                    model:   EntityMassactionField,
                    as:      'fields',
                    include: [{ model: EntityMassactionFieldOption, as: 'options' }],
                },
            ],
            order: [[orderBy, orderDir]],
            logging: console.log,
        });

        // Flatten: one row per option (or per field if no options, or per massaction if no fields)
        const grid_rows = [];
        rows.forEach(ma => {
            const fields = (ma.fields || []).sort((a, b) => a.position - b.position);
            if (!fields.length) {
                grid_rows.push(this._flatRow(ma, null, null));
            } else {
                fields.forEach(field => {
                    const options = (field.options || []).sort((a, b) => a.position - b.position);
                    if (!options.length) {
                        grid_rows.push(this._flatRow(ma, field, null));
                    } else {
                        options.forEach(opt => grid_rows.push(this._flatRow(ma, field, opt)));
                    }
                });
            }
        });

        return {
            grid_rows,
            pagination: {
                current_page:   page,
                items_per_page: limit,
                total_items:    total,
                total_pages:    Math.ceil(total / limit) || 1,
            },
        };
    }

    // ── Private: upsert fields + options ─────────────────────
    async _upsertFields(massactionId, fields) {
        const incomingFieldIds = fields.filter(f => f.field_id).map(f => f.field_id);

        // Delete fields not in incoming list
        await EntityMassactionField.destroy({
            where: {
                massaction_id: massactionId,
                ...(incomingFieldIds.length ? { field_id: { [Op.notIn]: incomingFieldIds } } : {}),
            },
        });

        for (const f of fields) {
            let fieldId = f.field_id;
            const sourceType = f.source_type || f.options_source || null;
            const optionApi = f.option_api || f.options_api || null;

            if (fieldId) {
                await EntityMassactionField.update(
                    {
                        parent_field_id:  f.parent_field_id  ?? null,
                        parent_option_id: f.parent_option_id ?? null,
                        field_name:       f.field_name,
                        label:            f.label,
                        field_type:       f.field_type,
                        placeholder:      f.placeholder      || null,
                        is_required:      f.is_required       ? 1 : 0,
                        source_type:      sourceType,
                        option_api:       optionApi,
                        position:         f.position         ?? 0.00,
                    },
                    { where: { field_id: fieldId, massaction_id: massactionId } }
                );
            } else {
                const created = await EntityMassactionField.create({
                    massaction_id:    massactionId,
                    parent_field_id:  f.parent_field_id  ?? null,
                    parent_option_id: f.parent_option_id ?? null,
                    field_name:       f.field_name,
                    label:            f.label,
                    field_type:       f.field_type,
                    placeholder:      f.placeholder      || null,
                    is_required:      f.is_required       ? 1 : 0,
                    source_type:      sourceType,
                    option_api:       optionApi,
                    position:         f.position         ?? 0.00,
                });
                fieldId = created.field_id;
            }

            // Handle options
            if (sourceType === 'static' && Array.isArray(f.options)) {
                await this._upsertOptions(fieldId, f.options);
            } else if (sourceType === 'api') {
                // Delete all static options if source changed to api
                await EntityMassactionFieldOption.destroy({ where: { field_id: fieldId } });
            }
        }
    }

    async _upsertOptions(fieldId, options) {
        const incomingOptionIds = options.filter(o => o.option_id).map(o => o.option_id);

        // Delete options not in incoming list
        await EntityMassactionFieldOption.destroy({
            where: {
                field_id: fieldId,
                ...(incomingOptionIds.length ? { option_id: { [Op.notIn]: incomingOptionIds } } : {}),
            },
        });

        for (const o of options) {
            if (o.option_id) {
                await EntityMassactionFieldOption.update(
                    { option_label: o.option_label, option_value: o.option_value, position: o.position ?? 0.00 },
                    { where: { option_id: o.option_id, field_id: fieldId } }
                );
            } else {
                await EntityMassactionFieldOption.create({
                    field_id:     fieldId,
                    option_label: o.option_label,
                    option_value: o.option_value,
                    position:     o.position ?? 0.00,
                });
            }
        }
    }

    // ── Private helpers ───────────────────────────────────────
    _flatRow(ma, field, opt) {
        return {
            // massaction level
            massaction_id:     ma.massaction_id,
            entity_name:       ma.entity?.entity_name || '—',
            action_code:       ma.action_code,
            label:             ma.label,
            api_endpoint:      ma.api_endpoint,
            method:            ma.method,
            selection_type:    ma.selection_type,
            on_success:        ma.on_success,
            on_success_config: ma.on_success_config || null,
            position:          ma.position,
            is_active:         ma.is_active,
            field_count:       (ma.fields || []).length,
            // field level
            field_id:          field?.field_id          ?? null,
            parent_field_id:   field?.parent_field_id   ?? null,
            parent_option_id:  field?.parent_option_id  ?? null,
            field_name:        field?.field_name        ?? '—',
            field_label:       field?.label             ?? '—',
            field_type:        field?.field_type        ?? '—',
            placeholder:       field?.placeholder       ?? '—',
            is_required:       field?.is_required       ?? null,
            source_type:       field?.source_type       ?? field?.options_source ?? '—',
            options_source:    field?.source_type       ?? field?.options_source ?? '—',
            option_api:        field?.option_api        ?? field?.options_api    ?? '—',
            options_api:       field?.option_api        ?? field?.options_api    ?? '—',
            field_position:    field?.position          ?? '—',
            // option level
            option_id:         opt?.option_id    ?? null,
            option_label:      opt?.option_label ?? '—',
            option_value:      opt?.option_value ?? '—',
            option_position:   opt?.position     ?? '—',
        };
    }

}

module.exports = new EntityMassactionService();
