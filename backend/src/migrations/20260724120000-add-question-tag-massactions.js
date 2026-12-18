'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // Clean up any existing or partial massaction records for add_tag / remove_tag for entity_id = 29
        const existing = await queryInterface.sequelize.query(
            `SELECT massaction_id FROM entity_massaction WHERE entity_id = 29 AND action_code IN ('add_tag', 'remove_tag')`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        const existingIds = existing.map(m => m.massaction_id);
        if (existingIds.length > 0) {
            await queryInterface.bulkDelete('entity_massaction_field', {
                massaction_id: existingIds
            });
            await queryInterface.bulkDelete('entity_massaction', {
                massaction_id: existingIds
            });
        }

        // 1. Add "Add Tag" and "Remove Tag" mass actions for Question entity (entity_id = 29)
        await queryInterface.bulkInsert('entity_massaction', [
            {
                entity_id: 29,
                action_code: "add_tag",
                label: "Add Tag",
                api_endpoint: "/questions/mass-add-tag",
                method: "POST",
                selection_type: "multiple",
                on_success: "refresh_grid",
                on_success_config: null,
                position: 10,
                is_active: 1,
                created_at: new Date(),
                updated_at: new Date()
            },
            {
                entity_id: 29,
                action_code: "remove_tag",
                label: "Remove Tag",
                api_endpoint: "/questions/mass-remove-tag",
                method: "POST",
                selection_type: "multiple",
                on_success: "refresh_grid",
                on_success_config: null,
                position: 11,
                is_active: 1,
                created_at: new Date(),
                updated_at: new Date()
            }
        ]);

        // Fetch inserted massaction IDs
        const massactions = await queryInterface.sequelize.query(
            `SELECT massaction_id, action_code FROM entity_massaction WHERE entity_id = 29 AND action_code IN ('add_tag', 'remove_tag')`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        const addTagAction = massactions.find(m => m.action_code === 'add_tag');
        const removeTagAction = massactions.find(m => m.action_code === 'remove_tag');

        const fieldsToInsert = [];
        if (addTagAction) {
            fieldsToInsert.push({
                massaction_id: addTagAction.massaction_id,
                parent_field_id: null,
                parent_option_id: null,
                field_name: "tag_name",
                label: "Tag Name",
                field_type: "text",
                placeholder: "Type or select tag...",
                is_required: 1,
                source_type: "api",
                option_api: "/questions/tag-options",
                position: 1,
                created_at: new Date(),
                updated_at: new Date()
            });
        }

        if (removeTagAction) {
            fieldsToInsert.push({
                massaction_id: removeTagAction.massaction_id,
                parent_field_id: null,
                parent_option_id: null,
                field_name: "tag_name",
                label: "Tag Name",
                field_type: "text",
                placeholder: "Type or select tag...",
                is_required: 1,
                source_type: "api",
                option_api: "/questions/tag-options",
                position: 1,
                created_at: new Date(),
                updated_at: new Date()
            });
        }

        if (fieldsToInsert.length > 0) {
            await queryInterface.bulkInsert('entity_massaction_field', fieldsToInsert);
        }
    },

    down: async (queryInterface, Sequelize) => {
        const massactions = await queryInterface.sequelize.query(
            `SELECT massaction_id FROM entity_massaction WHERE entity_id = 29 AND action_code IN ('add_tag', 'remove_tag')`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        const massactionIds = massactions.map(m => m.massaction_id);
        if (massactionIds.length > 0) {
            await queryInterface.bulkDelete('entity_massaction_field', {
                massaction_id: massactionIds
            });
            await queryInterface.bulkDelete('entity_massaction', {
                massaction_id: massactionIds
            });
        }
    }
};
