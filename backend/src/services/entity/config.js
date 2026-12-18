'use strict';

const { Entity, EntityColumn, ColumnGroup, EntityMassaction, EntityMassactionField, EntityMassactionFieldOption, EntityColumnDependency, sequelize } = require('../../models');
const Helper = require('../../helpers/data');

class EntityConfigService {
    async getConfig(entityCode) {
        const entity = await Entity.findOne({
            where: { entity_code: entityCode, status: 1 },
        });
        if (!entity) return null;

        const groups = await ColumnGroup.findAll({
            where: { entity_id: entity.entity_id }
        });
        const generalGroup = groups.find(g => g.group_code === 'general');
        const generalPosition = generalGroup ? parseFloat(generalGroup.position) : 1.00;

        const entityColumns = await EntityColumn.findAll({
            where: { entity_id: entity.entity_id },
            include: [{ model: ColumnGroup, as: 'group' }],
            order: [
                [sequelize.literal('COALESCE(`group`.`position`, 0.00)'), 'ASC'],
                ['position', 'ASC']
            ],
        });

        const columnIds = entityColumns.map(c => c.column_id);
        const dependencyRows = await EntityColumnDependency.findAll({
            where: { dependent_column_id: columnIds },
            include: [{ model: EntityColumn, as: 'column', attributes: ['code'] }]
        });

        const depsByDependentId = {};
        for (const dep of dependencyRows) {
            const depId = dep.dependent_column_id;
            if (!depsByDependentId[depId]) {
                depsByDependentId[depId] = [];
            }
            depsByDependentId[depId].push({
                parent_code: dep.column?.code || null,
                optional: dep.optional === 1
            });
        }

        const columns = await Promise.all(
            entityColumns.map(async (col) => {
                let options = [];
                if (col.ref_code) {
                    const tableFieldService = require('../table/field');
                    options = await tableFieldService.getFieldOptionsByRefCode(col.ref_code);
                }
                if (!options || options.length === 0) {
                    options = await Helper.getColumnOptions(col.code, col.filter_component, { entityCode: entity.entity_code });
                }
                const encryptedEntityId = await Helper.encryptValue(String(col.entity_id));
                const dependencies = depsByDependentId[col.column_id] || [];
                const encryptedGroupId = col.group?.group_id
                    ? await Helper.encryptValue(String(col.group.group_id))
                    : null;
                return {
                    column_code:        col.code,
                    column_label:       col.name,
                    filter_component:   col.filter_component,
                    position:           col.position,
                    is_default_checked: col.is_default_checked,
                    is_enabled:         col.is_enabled,
                    is_static:          col.is_static,
                    entity_id:          encryptedEntityId,
                    group_name:         col.group?.group_name || 'General',
                    group_code:         col.group?.group_code || 'general',
                    group_id:           encryptedGroupId,
                    group_position:     col.group?.position ?? generalPosition,
                    group_border_color: col.group?.border_color || null,
                    group_bg_color:     col.group?.bg_color || null,
                    alignment:          col.alignment,
                    column_width:       col.column_width || null,
                    is_sortable:        col.is_sortable,
                    is_filtrable:       col.is_filtrable,
                    options,
                    dependencies,
                };
            })
        );

        const massactionRows = await EntityMassaction.findAll({
            where: { entity_id: entity.entity_id, is_active: 1 },
            include: [{
                model: EntityMassactionField,
                as: 'fields',
                include: [{
                    model: EntityMassactionFieldOption,
                    as: 'options',
                    order: [['position', 'ASC']],
                }],
            }],
            order: [['position', 'ASC']],
        });

        const massactions = massactionRows.map((ma) => ({
            massaction_id:     ma.massaction_id,
            action_code:       ma.action_code,
            label:             ma.label,
            api_endpoint:      ma.api_endpoint,
            method:            ma.method,
            selection_type:    ma.selection_type,
            on_success:        ma.on_success,
            on_success_config: ma.on_success_config || null,
            fields: (ma.fields || [])
                .sort((a, b) => a.position - b.position)
                .map((f) => ({
                    field_id:        f.field_id,
                    field_name:      f.field_name,
                    label:           f.label,
                    field_type:      f.field_type,
                    placeholder:     f.placeholder || null,
                    is_required:     !!f.is_required,
                    source_type:     f.source_type || null,
                    options_source:  f.source_type || null,
                    option_api:      f.source_type === 'api' ? f.option_api : null,
                    options_api:     f.source_type === 'api' ? f.option_api : null,
                    // Static options from the dedicated table
                    static_options:  f.source_type === 'static'
                        ? (f.options || [])
                            .sort((a, b) => a.position - b.position)
                            .map(o => ({ option_id: o.option_id, label: o.option_label, value: o.option_value }))
                        : [],
                    // Parent dependency
                    parent_field_id:  f.parent_field_id  || null,
                    parent_option_id: f.parent_option_id || null,
                })),
        }));

        return {
            entity: {
                entity_code:            entity.entity_code,
                entity_name:            entity.entity_name,
                default_sort_field:     entity.default_sort_field,
                default_sort_direction: entity.default_sort_direction,
            },
            columns,
            massactions,
        };
    }

    async getColumnOptions(entityId, columnCode, queryParams = {}) {
        const column = await EntityColumn.findOne({
            where: { entity_id: entityId, code: columnCode },
            include: [{ model: Entity, as: 'entity' }]
        });
        if (!column) return [];
        let options = [];
        if (column.ref_code) {
            const tableFieldService = require('../table/field');
            options = await tableFieldService.getFieldOptionsByRefCode(column.ref_code);
        }
        if (!options || options.length === 0) {
            const entityCode = column.entity?.entity_code || null;
            options = await Helper.getColumnOptions(column.code, column.filter_component, { ...queryParams, entityCode });
        }
        return options;
    }
}

module.exports = new EntityConfigService();
