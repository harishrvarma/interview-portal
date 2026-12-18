'use strict';

const { EntityColumn, ColumnGroup, Entity } = require('../../models');
const { Op } = require('sequelize');
const coreService = require('../core');
const Helper = require('../../helpers/data');

class EntityColumnService {

    // ── Form options ──────────────────────────────────────────
    async getFormOptions(entity_id = null) {
        const groupWhere = entity_id ? { entity_id } : {};
        const [groups, entities] = await Promise.all([
            ColumnGroup.findAll({ where: groupWhere, order: [['position', 'ASC']] }),
            Entity.findAll({ where: { status: 1 }, order: [['entity_name', 'ASC']] }),
        ]);
        return {
            groupOptions:  groups.map(g  => ({ value: String(g.group_id),   label: g.group_name })),
            entityOptions: entities.map(e => ({ value: String(e.entity_id), label: e.entity_name })),
        };
    }

    // ── Get by PK ─────────────────────────────────────────────
    async getColumnById(id) {
        return await EntityColumn.findByPk(id, {
            include: [
                { model: ColumnGroup, as: 'group', attributes: ['group_id', 'group_name'] },
                { model: Entity,      as: 'entity', attributes: ['entity_id', 'entity_name'] },
            ],
        });
    }

    // ── Check duplicate code within same entity ───────────────
    async getColumnByCode(entity_id, code, excludeId = null) {
        const where = { entity_id, code };
        if (excludeId) where.column_id = { [Op.ne]: excludeId };
        return await EntityColumn.findOne({ where });
    }

    // ── Create ────────────────────────────────────────────────
    async create(data) {
        const columnData = { ...data };
        if (columnData.group_id !== undefined) columnData.group_id = parseInt(columnData.group_id) || null;
        if (columnData.position !== undefined) columnData.position = parseFloat(columnData.position) || 0.00;
        return await EntityColumn.create(columnData);
    }

    // ── Update ────────────────────────────────────────────────
    async update(columnId, data) {
        const columnData = { ...data };
        if (columnData.group_id   !== undefined) columnData.group_id   = parseInt(columnData.group_id)   || null;
        if (columnData.position !== undefined) columnData.position = parseFloat(columnData.position) || 0.00;
        if (columnData.entity_id  !== undefined) columnData.entity_id  = parseInt(columnData.entity_id);
        await EntityColumn.update(columnData, { where: { column_id: columnId } });
    }

    // ── Delete ────────────────────────────────────────────────
    async delete(columnId) {
        await EntityColumn.destroy({ where: { column_id: columnId } });
    }

    // ── Update multiple column positions ──────────────────────
    async updatePositions(entityId, positions) {
        for (const pos of positions) {
            const updateData = {
                position: parseFloat(pos.position) || 0.00
            };
            if (pos.name !== undefined) updateData.name = pos.name;
            if (pos.alignment !== undefined) updateData.alignment = pos.alignment;
            if (pos.is_default_checked !== undefined) updateData.is_default_checked = pos.is_default_checked ? 1 : 0;
            if (pos.is_enabled !== undefined) updateData.is_enabled = pos.is_enabled ? 1 : 0;
            if (pos.is_sortable !== undefined) updateData.is_sortable = pos.is_sortable ? 1 : 0;
            if (pos.is_filtrable !== undefined) updateData.is_filtrable = pos.is_filtrable ? 1 : 0;
            if (pos.column_width !== undefined) updateData.column_width = pos.column_width;
            if (pos.group_id !== undefined) {
                let decryptedGroupId = null;
                if (pos.group_id) {
                    if (/^\d+$/.test(String(pos.group_id))) {
                        decryptedGroupId = parseInt(pos.group_id);
                    } else {
                        decryptedGroupId = parseInt(await Helper.decryptValue(pos.group_id));
                    }
                }
                updateData.group_id = decryptedGroupId || null;
            }

            await EntityColumn.update(
                updateData,
                { where: { entity_id: entityId, code: pos.column_code } }
            );
        }
    }

    // ── Grid list for a specific entity ───────────────────────
    async get({ entity_id, filters = {}, page = 1, limit = 10, sort_by = 'column_id', sort_dir = 'DESC' }) {
        const where = {};

        if (entity_id) where.entity_id = entity_id;

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'column_id',          value: filters.column_id },
            { type: 'multiselect',  column: 'entity_id',          value: filters.entity_id || filters.entity_name,  cast: 'int' },
            { type: 'text',         column: 'code',               value: filters.code },
            { type: 'text',         column: 'name',               value: filters.name },
            { type: 'multiselect',  column: 'group_id',           value: filters.group_id || filters.group_name,   cast: 'int' },
            { type: 'text',         column: 'filter_component',   value: filters.filter_component },
            { type: 'text',         column: 'description',        value: filters.description },
            { type: 'multiselect',  column: 'is_default_checked', value: filters.is_default_checked },
            { type: 'number_range', column: 'position',         value: filters.position },
            { type: 'multiselect',  column: 'is_enabled',         value: filters.is_enabled },
            { type: 'multiselect',  column: 'is_static',          value: filters.is_static },
            { type: 'multiselect',  column: 'alignment',          value: filters.alignment },
        ]);

        const ALLOWED_SORT = ['column_id', 'code', 'name', 'position', 'filter_component', 'is_enabled'];
        const orderBy  = ALLOWED_SORT.includes(sort_by)                   ? sort_by               : 'column_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const { count, rows } = await EntityColumn.findAndCountAll({
            where,
            distinct: true,
            include: [
                { model: ColumnGroup, as: 'group', attributes: ['group_name'] },
                { model: Entity,      as: 'entity', attributes: ['entity_name'] },
            ],
            order:  [[orderBy, orderDir]],
            limit,
            offset: (page - 1) * limit,
        });

        return {
            grid_rows: rows.map(col => ({
                id:                 col.column_id,
                column_id:          col.column_id,
                entity_id:          col.entity_id,
                entity_name:        col.entity?.entity_name || '—',
                code:               col.code,
                name:               col.name,
                group_id:           col.group_id,
                group_name:         col.group?.group_name || '—',
                filter_component:   col.filter_component || '—',
                description:        col.description || '—',
                position:           col.position,
                is_default_checked: col.is_default_checked,
                is_enabled:         col.is_enabled,
                is_static:          col.is_static,
                alignment:          col.alignment,
            })),
            pagination: {
                current_page:   page,
                items_per_page: limit,
                total_items:    count,
                total_pages:    Math.ceil(count / limit) || 1,
            },
        };
    }
}

module.exports = new EntityColumnService();
