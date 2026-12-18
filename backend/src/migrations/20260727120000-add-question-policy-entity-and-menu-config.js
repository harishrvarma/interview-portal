'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            // 1. Create Entity Record for 'question_policy'
            const [entityResult] = await queryInterface.sequelize.query(
                `INSERT INTO entity (entity_code, entity_name, default_sort_field, default_sort_direction, status, created_at, updated_at)
                 VALUES ('question_policy', 'Question Policies', 'policy_id', 'DESC', 1, NOW(), NOW())`,
                { transaction }
            );
            const policyEntityId = entityResult;

            // 2. Add Navigation Menu Item under Master Entries -> Questions
            const [parentMenus] = await queryInterface.sequelize.query(
                `SELECT menu_id, path_ids, level_depth FROM menu WHERE title IN ('Questions', 'Master Entries', 'Question Management', 'Settings') ORDER BY (title = 'Questions') DESC, (title = 'Master Entries') DESC, menu_id ASC LIMIT 1`,
                { transaction }
            );
            const parentMenu = parentMenus.length > 0 ? parentMenus[0] : { menu_id: 3, path_ids: '3', level_depth: 0 };

            const [menuResult] = await queryInterface.sequelize.query(
                `INSERT INTO menu (parent_id, title, menu_type, route_path, icon_class, position, is_active, created_at, updated_at, path_ids, level_depth)
                 VALUES (${parentMenu.menu_id}, 'Question Policies', 'LINK', '/admin/question-policies', NULL, 30, 1, NOW(), NOW(), '', 0)`,
                { transaction }
            );
            const newMenuId = menuResult;
            const newPathIds = `${parentMenu.path_ids}/${newMenuId}`;
            const newLevelDepth = parentMenu.level_depth + 1;
            await queryInterface.sequelize.query(
                `UPDATE menu SET path_ids = '${newPathIds}', level_depth = ${newLevelDepth} WHERE menu_id = ${newMenuId}`,
                { transaction }
            );

            // 3. Create Entity View and 2 Tabs (Policy Info & Policy Rule)
            const [viewResult] = await queryInterface.sequelize.query(
                `INSERT INTO entity_view (entity_id, view_code, label, render_mode, position, is_active, created_at, updated_at)
                 VALUES (${policyEntityId}, 'question_policy_form', 'Question Policy Form', 'page', 1.00, 1, NOW(), NOW())`,
                { transaction }
            );
            const policyViewId = viewResult;

            await queryInterface.sequelize.query(
                `INSERT INTO entity_view_tab (view_id, tab_code, label, component_name, position, is_active, created_at, updated_at)
                 VALUES 
                 (${policyViewId}, 'question_policy_info', 'Policy Info', 'QuestionPolicyInfoTab', 1.00, 1, NOW(), NOW()),
                 (${policyViewId}, 'question_policy_rule', 'Policy Rule', 'QuestionPolicyRuleTab', 2.00, 1, NOW(), NOW())`,
                { transaction }
            );

            // 4. Create Column Group ('general')
            const [groupResult] = await queryInterface.sequelize.query(
                `INSERT INTO entity_column_group (entity_id, group_name, group_code, position, created_at, updated_at)
                 VALUES (${policyEntityId}, 'General', 'general', 1.00, NOW(), NOW())`,
                { transaction }
            );
            const groupId = groupResult;

            // 5. Create Entity Columns
            const columns = [
                { code: 'policy_id', name: 'ID', filter_component: 'number_range', ref_code: null, position: 1.00, is_default_checked: 1, align: 'Left' },
                { code: 'name', name: 'Policy Name', filter_component: 'text', ref_code: null, position: 2.00, is_default_checked: 1, align: 'Left' },
                { code: 'title', name: 'Title', filter_component: 'text', ref_code: null, position: 3.00, is_default_checked: 1, align: 'Left' },
                { code: 'description', name: 'Description', filter_component: 'text', ref_code: null, position: 4.00, is_default_checked: 0, align: 'Left' },
                { code: 'total_marks', name: 'Total Marks', filter_component: 'number_range', ref_code: null, position: 5.00, is_default_checked: 1, align: 'Right' },
                { code: 'duration_minutes', name: 'Duration (Mins)', filter_component: 'number_range', ref_code: null, position: 6.00, is_default_checked: 1, align: 'Right' },
                { code: 'difficulty_status_id', name: 'Difficulty Level', filter_component: 'multiselect', ref_code: 'difficulty_status', position: 7.00, is_default_checked: 1, align: 'Center' },
                { code: 'is_active', name: 'Is Active', filter_component: 'multiselect', ref_code: 'global_yes_no', position: 8.00, is_default_checked: 1, align: 'Center' }
            ];

            for (const col of columns) {
                const refCodeVal = col.ref_code ? `'${col.ref_code}'` : 'NULL';
                await queryInterface.sequelize.query(
                    `INSERT INTO entity_column (group_id, entity_id, code, name, filter_component, ref_code, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, created_at, updated_at)
                     VALUES (${groupId}, ${policyEntityId}, '${col.code}', '${col.name}', '${col.filter_component}', ${refCodeVal}, ${col.position}, ${col.is_default_checked}, 1, 1, '${col.align}', 1, 1, NOW(), NOW())`,
                    { transaction }
                );
            }

            // 6. Create Mass Action for Delete Policy
            await queryInterface.sequelize.query(
                `INSERT INTO entity_massaction (entity_id, action_code, label, api_endpoint, method, selection_type, on_success, on_success_config, position, is_active, created_at, updated_at)
                 VALUES (${policyEntityId}, 'mass_delete', 'Delete Policy', '/question-policies/mass-delete', 'POST', 'multiple', 'refresh_grid', NULL, 98, 1, NOW(), NOW())`,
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
                `SELECT entity_id FROM entity WHERE entity_code = 'question_policy'`,
                { transaction }
            );
            if (entities.length > 0) {
                const policyEntityId = entities[0].entity_id;
                await queryInterface.sequelize.query(`DELETE FROM entity_massaction WHERE entity_id = ${policyEntityId}`, { transaction });
                await queryInterface.sequelize.query(`DELETE FROM entity_column WHERE entity_id = ${policyEntityId}`, { transaction });
                await queryInterface.sequelize.query(`DELETE FROM entity_column_group WHERE entity_id = ${policyEntityId}`, { transaction });

                const [views] = await queryInterface.sequelize.query(`SELECT view_id FROM entity_view WHERE entity_id = ${policyEntityId}`, { transaction });
                for (const v of views) {
                    await queryInterface.sequelize.query(`DELETE FROM entity_view_tab WHERE view_id = ${v.view_id}`, { transaction });
                }
                await queryInterface.sequelize.query(`DELETE FROM entity_view WHERE entity_id = ${policyEntityId}`, { transaction });
                await queryInterface.sequelize.query(`DELETE FROM entity WHERE entity_id = ${policyEntityId}`, { transaction });
            }
            await queryInterface.sequelize.query(`DELETE FROM menu WHERE route_path = '/admin/question-policies'`, { transaction });

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
};
