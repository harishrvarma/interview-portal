'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            // 1. Create Entity Record for 'tag'
            const [entityResult] = await queryInterface.sequelize.query(
                `INSERT INTO entity (entity_code, entity_name, default_sort_field, default_sort_direction, status, created_at, updated_at)
                 VALUES ('tag', 'Tags', 'position', 'ASC', 1, NOW(), NOW())`,
                { transaction }
            );
            const tagEntityId = entityResult;

            // 2. Add Navigation Menu Item under Settings or Master Entries
            const [parentMenus] = await queryInterface.sequelize.query(
                `SELECT menu_id, path_ids, level_depth FROM menu WHERE title IN ('Master Entries', 'Settings') ORDER BY (title = 'Master Entries') DESC, menu_id ASC LIMIT 1`,
                { transaction }
            );
            const parentMenu = parentMenus.length > 0 ? parentMenus[0] : { menu_id: 3, path_ids: '3', level_depth: 0 };

            const [menuResult] = await queryInterface.sequelize.query(
                `INSERT INTO menu (parent_id, title, menu_type, route_path, icon_class, position, is_active, created_at, updated_at, path_ids, level_depth)
                 VALUES (${parentMenu.menu_id}, 'Tags', 'LINK', '/admin/tags', NULL, 22, 1, NOW(), NOW(), '', 0)`,
                { transaction }
            );
            const newMenuId = menuResult;
            const newPathIds = `${parentMenu.path_ids}/${newMenuId}`;
            const newLevelDepth = parentMenu.level_depth + 1;
            await queryInterface.sequelize.query(
                `UPDATE menu SET path_ids = '${newPathIds}', level_depth = ${newLevelDepth} WHERE menu_id = ${newMenuId}`,
                { transaction }
            );

            // 3. Create Entity View and Tab
            const [viewResult] = await queryInterface.sequelize.query(
                `INSERT INTO entity_view (entity_id, view_code, label, render_mode, position, is_active, created_at, updated_at)
                 VALUES (${tagEntityId}, 'tag_form', 'Tag Form', 'page', 1.00, 1, NOW(), NOW())`,
                { transaction }
            );
            const tagViewId = viewResult;

            await queryInterface.sequelize.query(
                `INSERT INTO entity_view_tab (view_id, tab_code, label, position, is_active, created_at, updated_at)
                 VALUES (${tagViewId}, 'tag_info', 'General Info', 1.00, 1, NOW(), NOW())`,
                { transaction }
            );

            // 4. Create Column Group ('general')
            const [groupResult] = await queryInterface.sequelize.query(
                `INSERT INTO entity_column_group (entity_id, group_name, group_code, position, created_at, updated_at)
                 VALUES (${tagEntityId}, 'General', 'general', 1.00, NOW(), NOW())`,
                { transaction }
            );
            const groupId = groupResult;

            // 5. Create Entity Columns
            const columns = [
                { code: 'tag_id', name: 'Tag ID', filter_component: 'number_range', ref_code: null, position: 1.00, is_default_checked: 1, align: 'Left' },
                { code: 'name', name: 'Tag Name', filter_component: 'text', ref_code: null, position: 2.00, is_default_checked: 1, align: 'Left' },
                { code: 'position', name: 'Position', filter_component: 'number_range', ref_code: null, position: 3.00, is_default_checked: 1, align: 'Right' },
                { code: 'is_active', name: 'Is Active', filter_component: 'multiselect', ref_code: 'global_yes_no', position: 4.00, is_default_checked: 1, align: 'Center' },
            ];

            for (const col of columns) {
                const refCodeVal = col.ref_code ? `'${col.ref_code}'` : 'NULL';
                await queryInterface.sequelize.query(
                    `INSERT INTO entity_column (group_id, entity_id, code, name, filter_component, ref_code, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, created_at, updated_at)
                     VALUES (${groupId}, ${tagEntityId}, '${col.code}', '${col.name}', '${col.filter_component}', ${refCodeVal}, ${col.position}, ${col.is_default_checked}, 1, 1, '${col.align}', 1, 1, NOW(), NOW())`,
                    { transaction }
                );
            }

            // 6. Create Entity Mass Actions
            await queryInterface.sequelize.query(
                `INSERT INTO entity_massaction (entity_id, action_code, label, api_endpoint, method, selection_type, on_success, is_active, created_at, updated_at)
                 VALUES 
                 (${tagEntityId}, 'mass_delete', 'Delete Selected', '/tags/mass-delete', 'POST', 'multiple', 'refresh_grid', 1, NOW(), NOW())`,
                { transaction }
            );

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    },

    down: async (queryInterface, Sequelize) => {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            const [entities] = await queryInterface.sequelize.query(
                `SELECT entity_id FROM entity WHERE entity_code = 'tag'`,
                { transaction }
            );
            if (entities.length > 0) {
                const tagEntityId = entities[0].entity_id;
                await queryInterface.sequelize.query(`DELETE FROM entity_massaction WHERE entity_id = ${tagEntityId}`, { transaction });
                await queryInterface.sequelize.query(`DELETE FROM entity_column WHERE entity_id = ${tagEntityId}`, { transaction });
                await queryInterface.sequelize.query(`DELETE FROM entity_column_group WHERE entity_id = ${tagEntityId}`, { transaction });

                const [views] = await queryInterface.sequelize.query(`SELECT view_id FROM entity_view WHERE entity_id = ${tagEntityId}`, { transaction });
                for (const v of views) {
                    await queryInterface.sequelize.query(`DELETE FROM entity_view_tab WHERE view_id = ${v.view_id}`, { transaction });
                }
                await queryInterface.sequelize.query(`DELETE FROM entity_view WHERE entity_id = ${tagEntityId}`, { transaction });
                await queryInterface.sequelize.query(`DELETE FROM entity WHERE entity_id = ${tagEntityId}`, { transaction });
            }
            await queryInterface.sequelize.query(`DELETE FROM menu WHERE route_path = '/admin/tags'`, { transaction });

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
};
