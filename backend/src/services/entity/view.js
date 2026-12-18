'use strict';

const { Op }                              = require('sequelize');
const { Entity, EntityView, EntityViewTab } = require('../../models');
const coreService                         = require('../core');
const Helper                              = require('../../helpers/data');

class EntityViewService {

    // ── Config fetch (used by EntityFormTabs) ─────────────────
    async getView(entityCode, viewCode) {
        const entity = await Entity.findOne({ where: { entity_code: entityCode, status: 1 } });
        if (!entity) return null;

        const view = await EntityView.findOne({
            where: { entity_id: entity.entity_id, view_code: viewCode, is_active: 1 },
            include: [{ model: EntityViewTab, as: 'tabs', where: { is_active: 1 }, required: false }],
        });
        if (!view) return null;

        return {
            view_code:   view.view_code,
            label:       view.label,
            render_mode: view.render_mode,
            tabs: (view.tabs || [])
                .sort((a, b) => a.position - b.position)
                .map(t => ({
                    tab_code:       t.tab_code,
                    label:          t.label,
                    component_name: t.component_name,
                    is_default:     !!t.is_default,
                })),
        };
    }

    // ── Form options ──────────────────────────────────────────
    async getOptions() {
        return {
            entityOptions:     await Helper.getColumnOptions('entity_id'),
            renderModeOptions: await Helper.getColumnOptions('render_mode'),
            statusOptions:     Helper.getStatusOptions(),
        };
    }

    // ── Get by PK (with associations) ────────────────────────
    async getById(id) {
        return EntityView.findByPk(id, {
            include: [
                { model: Entity,        as: 'entity' },
                { model: EntityViewTab, as: 'tabs', order: [['position', 'ASC']] },
            ],
        });
    }

    // ── Get by PK for edit form — tab-aware ─────────────────
    async getByIdForTab(id, tab) {
        const view = await this.getById(id);
        if (!view) return null;

        const data = { view };

        // Load only what the requested tab needs
        switch (tab) {
            case 'entity_view_info':
                data.entityOptions     = await Helper.getColumnOptions('entity_id');
                data.renderModeOptions = await Helper.getColumnOptions('render_mode');
                data.statusOptions     = Helper.getStatusOptions();
                break;
            case 'entity_view_tabs':
                // tabs already included via getById
                break;
        }

        return data;
    }

    // ── Get by PK for edit form ───────────────────────────────
    async getByIdForEdit(id) {
        const view = await this.getById(id);
        if (!view) return null;
        return {
            view,
            entityOptions:     await Helper.getColumnOptions('entity_id'),
            renderModeOptions: await Helper.getColumnOptions('render_mode'),
            statusOptions:     Helper.getStatusOptions(),
        };
    }

    // ── Duplicate view_code check ─────────────────────────────
    async viewCodeExists(entityId, viewCode, excludeId = null) {
        const where = { entity_id: entityId, view_code: viewCode };
        if (excludeId) where.view_id = { [Op.ne]: excludeId };
        return !!(await EntityView.findOne({ where }));
    }

    // ── Create ────────────────────────────────────────────────
    async create({ entity_id, view_code, label, render_mode, position, is_active, tabs }) {
        const view = await EntityView.create({ entity_id, view_code, label, render_mode, position, is_active });
        if (tabs?.length) {
            await EntityViewTab.bulkCreate(tabs.map(t => ({ ...t, view_id: view.view_id })));
        }
        return view;
    }

    // ── Update ────────────────────────────────────────────────
    async update(id, { entity_id, view_code, label, render_mode, position, is_active, tabs }) {
        await EntityView.update(
            { entity_id, view_code, label, render_mode, position, is_active },
            { where: { view_id: id } }
        );

        if (tabs) {
            const incomingIds = tabs.filter(t => t.tab_id).map(t => t.tab_id);
            // Remove tabs not in the incoming list
            await EntityViewTab.destroy({
                where: { view_id: id, tab_id: { [Op.notIn]: incomingIds.length ? incomingIds : [0] } },
            });
            for (const t of tabs) {
                if (t.tab_id) {
                    await EntityViewTab.update(
                        { tab_code: t.tab_code, label: t.label, component_name: t.component_name, position: t.position, is_default: t.is_default, is_active: t.is_active },
                        { where: { tab_id: t.tab_id, view_id: id } }
                    );
                } else {
                    await EntityViewTab.create({ ...t, view_id: id });
                }
            }
        }
    }

    // ── Delete ────────────────────────────────────────────────
    async delete(id) {
        return EntityView.destroy({ where: { view_id: id } });
    }

    // ── Grid list ─────────────────────────────────────────────
    async list({ filters = {}, page = 1, limit = 10, sort_by = 'view_id', sort_dir = 'DESC' }) {
        const viewWhere = {};
        const tabWhere  = {};

        // ── View-level filters ───────────────────────────────────────
        coreService.applyFilters(viewWhere, [
            { type: 'number_range', column: 'view_id',     value: filters.view_id },
            { type: 'multiselect',  column: 'entity_id',   value: filters.entity_name, cast: 'int' },
            { type: 'text',         column: 'view_code',   value: filters.view_code },
            { type: 'text',         column: 'label',       value: filters.label },
            { type: 'multiselect',  column: 'render_mode', value: filters.render_mode },
            { type: 'multiselect',  column: 'is_active',   value: filters.is_active },
        ]);
        // ── Tab-level filters ───────────────────────────────────────
        coreService.applyFilters(tabWhere, [
            { type: 'text',         column: 'tab_code',       value: filters.tab_code },
            { type: 'text',         column: 'label',          value: filters.tab_label },
            { type: 'text',         column: 'component_name', value: filters.component_name },
            { type: 'number_range', column: 'position',       value: filters.tab_position },
            { type: 'multiselect',  column: 'is_default',     value: filters.is_default },
            { type: 'multiselect',  column: 'is_active',      value: filters.tab_is_active },
        ]);

        const hasTabFilters = Object.keys(tabWhere).length > 0;

        const ALLOWED  = ['view_id', 'entity_id', 'view_code', 'label', 'render_mode', 'position', 'is_active'];
        const orderBy  = ALLOWED.includes(sort_by) ? sort_by : 'view_id';
        const orderDir = (sort_dir || 'DESC').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

        // ── Step 1: find matching view_ids with all filters applied ────────
        // Using a separate query avoids subQuery/LIMIT issues with JOINs.
        const matchingViews = await EntityView.findAll({
            attributes: ['view_id'],
            where:      viewWhere,
            include:    hasTabFilters ? [{
                model:      EntityViewTab,
                as:         'tabs',
                attributes: [],
                required:   true,
                where:      tabWhere,
            }] : [],
            order:    [[orderBy, orderDir]],
            subQuery: false,
        });

        const matchingIds = [...new Set(matchingViews.map(v => v.view_id))];
        const total       = matchingIds.length;

        if (total === 0) {
            return {
                grid_rows:  [],
                pagination: { current_page: page, items_per_page: limit, total_items: 0, total_pages: 0 },
            };
        }

        // ── Step 2: paginate over matching ids, load full data ────────────
        const pagedIds = matchingIds.slice((page - 1) * limit, page * limit);

        const rows = await EntityView.findAll({
            where:   { view_id: { [Op.in]: pagedIds } },
            include: [
                { model: Entity,        as: 'entity', attributes: ['entity_name'] },
                { model: EntityViewTab, as: 'tabs' },
            ],
            order: [
                [orderBy, orderDir],
                [{ model: EntityViewTab, as: 'tabs' }, 'position', 'ASC'],
            ],
        });

        // Flatten: one row per tab, parent fields repeated
        const grid_rows = [];
        rows.forEach(view => {
            const tabs = view.tabs || [];
            if (!tabs.length) {
                grid_rows.push(this._flatRow(view, null));
            } else {
                tabs.forEach(tab => grid_rows.push(this._flatRow(view, tab)));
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

    // ── Private helpers ───────────────────────────────────────
    _flatRow(view, tab) {
        return {
            view_id:        view.view_id,
            entity_name:    view.entity?.entity_name || '—',
            view_code:      view.view_code,
            label:          view.label,
            render_mode:    view.render_mode,
            is_active:      view.is_active,
            tab_count:      (view.tabs || []).length,
            // tab fields
            tab_id:         tab?.tab_id          || null,
            tab_code:       tab?.tab_code        || '—',
            tab_label:      tab?.label           || '—',
            component_name: tab?.component_name  || '—',
            tab_position:   tab?.position        ?? '—',
            is_default:     tab?.is_default      ?? null,
            tab_is_active:  tab?.is_active       ?? null,
        };
    }

}

module.exports = new EntityViewService();
