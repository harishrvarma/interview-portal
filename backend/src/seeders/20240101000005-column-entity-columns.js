'use strict';

module.exports = {
    async up(queryInterface) {
        const now = new Date();

        // ── 1. entity record ──────────────────────────────────────
        await queryInterface.bulkInsert('entity', [{
            entity_code: 'column',
            entity_name: 'Column',
            default_sort_field: 'column_id',
            default_sort_direction: 'DESC',
            status: 1,
            created_at: now,
            updated_at: now,
        }]);

        const [[entityRow]] = await queryInterface.sequelize.query(
            `SELECT entity_id FROM entity WHERE entity_code = 'column' LIMIT 1`
        );
        const entityId = entityRow.entity_id;

        const [[group]] = await queryInterface.sequelize.query(
            `SELECT group_id FROM column_group WHERE group_code = 'general' LIMIT 1`
        );
        const groupId = group.group_id;

        // ── 2. entity_columns for column entity ───────────────────
        await queryInterface.bulkInsert('entity_column', [
            { entity_id: entityId, name: 'ID', code: 'column_id', group_id: groupId, filter_component: 'number_range', description: 'Column ID', position: 1.00, is_default_checked: 1, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Entity', code: 'entity_name', group_id: groupId, filter_component: 'multiselect', description: 'Entity Name', position: 2.00, is_default_checked: 1, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Column Code', code: 'code', group_id: groupId, filter_component: 'text', description: 'Column Code', position: 3.00, is_default_checked: 1, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Column Name', code: 'name', group_id: groupId, filter_component: 'text', description: 'Column Name', position: 4.00, is_default_checked: 1, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Description', code: 'description', group_id: groupId, filter_component: 'text', description: 'Description', position: 5.00, is_default_checked: 0, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Group ID', code: 'group_id', group_id: groupId, filter_component: 'multiselect', description: 'Group ID', position: 6.00, is_default_checked: 0, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Filter Component', code: 'filter_component', group_id: groupId, filter_component: 'text', description: 'Filter Component', position: 7.00, is_default_checked: 0, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Position', code: 'position', group_id: groupId, filter_component: 'number_range', description: 'Position', position: 8.00, is_default_checked: 0, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Default Checked', code: 'is_default_checked', group_id: groupId, filter_component: 'multiselect', description: 'Default Checked', position: 9.00, is_default_checked: 0, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Enabled', code: 'is_enabled', group_id: groupId, filter_component: 'multiselect', description: 'Enabled', position: 10.00, is_default_checked: 0, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Static', code: 'is_static', group_id: groupId, filter_component: 'multiselect', description: 'Static', position: 11.00, is_default_checked: 0, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Alignment', code: 'alignment', group_id: groupId, filter_component: 'multiselect', description: 'Alignment', position: 12.00, is_default_checked: 0, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
            { entity_id: entityId, name: 'Reference Code', code: 'ref_code', group_id: groupId, filter_component: 'text', description: 'Reference Code', position: 13.00, is_default_checked: 1, is_enabled: 1, is_static: 1, created_at: now, updated_at: now },
        ]);

        // ── 3. entity_view ────────────────────────────────────────
        await queryInterface.bulkInsert('entity_view', [{
            entity_id: entityId,
            view_code: 'column_form',
            label: 'Column Form',
            render_mode: 'page',
            position: 1.00,
            is_active: 1,
            created_at: now,
            updated_at: now,
        }]);

        const [[viewRow]] = await queryInterface.sequelize.query(
            `SELECT view_id FROM entity_view WHERE entity_id = ${entityId} AND view_code = 'column_form' LIMIT 1`
        );

        await queryInterface.bulkInsert('entity_view_tab', [{
            view_id: viewRow.view_id,
            tab_code: 'column_info',
            label: 'Column Info',
            component_name: 'ColumnInfoTab',
            position: 1.00,
            is_default: 1,
            is_active: 1,
            created_at: now,
            updated_at: now,
        }]);
    },

    async down(queryInterface) {
        const [[entityRow]] = await queryInterface.sequelize.query(
            `SELECT entity_id FROM entity WHERE entity_code = 'column' LIMIT 1`
        );
        if (entityRow) {
            await queryInterface.bulkDelete('entity_column', { entity_id: entityRow.entity_id }, {});
        }
        await queryInterface.bulkDelete('entity_view_tab', { tab_code: 'column_info' }, {});
        await queryInterface.bulkDelete('entity_view', { view_code: 'column_form' }, {});
        await queryInterface.bulkDelete('entity', { entity_code: 'column' }, {});
    },
};
