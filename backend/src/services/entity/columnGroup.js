'use strict';

const { ColumnGroup, Entity, EntityColumn, sequelize } = require('../../models');
const { Op } = require('sequelize');
const { ValidationError } = require('../../utils/errors');
const coreService = require('../core');

class ColumnGroupService {
    async getFormOptions() {
        const entities = await Entity.findAll({ where: { status: 1 }, order: [['entity_name', 'ASC']] });
        return {
            entityOptions: entities.map(e => ({ value: String(e.entity_id), label: e.entity_name }))
        };
    }

    async getGroupById(id) {
        return await ColumnGroup.findByPk(id, {
            include: [{ model: Entity, as: 'entity', attributes: ['entity_id', 'entity_name'] }]
        });
    }

    async create(data) {
        const groupData = { ...data };
        if (groupData.entity_id !== undefined) groupData.entity_id = parseInt(groupData.entity_id);
        if (groupData.position !== undefined) groupData.position = parseFloat(groupData.position) || 0.00;
        return await ColumnGroup.create(groupData);
    }

    async update(id, data) {
        const groupData = { ...data };
        if (groupData.entity_id !== undefined) groupData.entity_id = parseInt(groupData.entity_id);
        if (groupData.position !== undefined) groupData.position = parseFloat(groupData.position) || 0.00;
        await ColumnGroup.update(groupData, { where: { group_id: id } });
    }

    async delete(id) {
        const group = await ColumnGroup.findByPk(id);
        if (!group) return;

        // Prevent deleting the default General group
        if (group.group_code === 'general') {
            throw new ValidationError('The default General group cannot be deleted.');
        }

        // Find the fallback General group of the same entity
        const generalGroup = await ColumnGroup.findOne({
            where: {
                entity_id: group.entity_id,
                group_code: 'general'
            }
        });

        // Reassign columns of the deleted group to General group of the same entity
        if (generalGroup) {
            await EntityColumn.update(
                { group_id: generalGroup.group_id },
                { where: { group_id: id } }
            );
        }

        await ColumnGroup.destroy({ where: { group_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'group_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'group_id',   value: filters.group_id },
            { type: 'multiselect',  column: 'entity_id',  value: filters.entity_id || filters.entity_name, cast: 'int' },
            { type: 'text',         column: 'group_code', value: filters.group_code },
            { type: 'text',         column: 'group_name', value: filters.group_name },
            { type: 'number_range', column: 'position',   value: filters.position },
        ]);

        const ALLOWED_SORT = ['group_id', 'group_name', 'group_code', 'position'];
        const orderBy = ALLOWED_SORT.includes(sort_by) ? sort_by : 'group_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const { count, rows } = await ColumnGroup.findAndCountAll({
            where,
            distinct: true,
            include: [
                { model: Entity, as: 'entity', attributes: ['entity_name'] }
            ],
            attributes: {
                include: [
                    [
                        ColumnGroup.sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM entity_column AS ec
                            WHERE ec.group_id = ColumnGroup.group_id
                        )`),
                        'columns_count'
                    ]
                ]
            },
            order: [[orderBy, orderDir]],
            limit,
            offset: (page - 1) * limit,
        });

        return {
            grid_rows: rows.map(g => ({
                id: g.group_id,
                group_id: g.group_id,
                entity_id: g.entity_id,
                entity_name: g.entity?.entity_name || '—',
                group_name: g.group_name,
                group_code: g.group_code,
                position: g.position,
                border_color: g.border_color || null,
                bg_color: g.bg_color || null,
                columns_count: g.getDataValue('columns_count') || 0
            })),
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit) || 1,
            }
        };
    }

    async mapColumns(groupId, entityId, columnIds) {
        // 1. Clear group_id for all columns of this entity currently in this group but not in selection
        await EntityColumn.update(
            { group_id: null },
            {
                where: {
                    entity_id: entityId,
                    group_id: groupId,
                    column_id: { [Op.notIn]: columnIds.length ? columnIds : [0] }
                }
            }
        );

        // 2. Set group_id to groupId for selected columns
        if (columnIds.length) {
            await EntityColumn.update(
                { group_id: groupId },
                {
                    where: {
                        entity_id: entityId,
                        column_id: { [Op.in]: columnIds }
                    }
                }
            );
        }
    }

    /**
     * Fetch all entity columns (for the entity that owns this group),
     * ordered by group position ASC then column position ASC.
     * Returns each column with a flag indicating if it belongs to this group.
     */
    async getGroupColumns(groupId) {
        const group = await ColumnGroup.findByPk(groupId, { attributes: ['group_id', 'entity_id'] });
        if (!group) return [];

        const columns = await EntityColumn.findAll({
            where: { entity_id: group.entity_id },
            include: [
                {
                    model: ColumnGroup,
                    as: 'group',
                    attributes: ['group_id', 'group_name', 'position'],
                    required: false,
                }
            ],
            order: [
                [sequelize.literal('COALESCE(`group`.`position`, 0.00)'), 'ASC'],
                ['position', 'ASC'],
            ],
        });

        return columns.map(col => ({
            column_id:        col.column_id,
            column_name:      col.name,
            column_code:      col.code,
            group_name:       col.group?.group_name || 'General',
            is_in_group:      col.group_id === groupId,
        }));
    }

    async updatePositions(positions) {
        for (const pos of positions) {
            const groupId = parseInt(pos.group_id);
            if (!isNaN(groupId)) {
                await ColumnGroup.update(
                    { position: parseFloat(pos.position) || 0.00 },
                    { where: { group_id: groupId } }
                );
            }
        }
    }
}

module.exports = new ColumnGroupService();
