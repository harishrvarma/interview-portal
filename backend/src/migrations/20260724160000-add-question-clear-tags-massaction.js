'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // Clean up any existing clear_tags massaction for question entity (entity_id = 29)
        const existing = await queryInterface.sequelize.query(
            `SELECT massaction_id FROM entity_massaction WHERE entity_id = 29 AND action_code = 'clear_tags'`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (existing.length > 0) {
            const ids = existing.map(m => m.massaction_id);
            await queryInterface.bulkDelete('entity_massaction_field', { massaction_id: ids });
            await queryInterface.bulkDelete('entity_massaction', { massaction_id: ids });
        }

        // Insert "Clear Tags" mass action — no fields needed (no input required from user)
        await queryInterface.bulkInsert('entity_massaction', [
            {
                entity_id: 29,
                action_code: 'clear_tags',
                label: 'Clear Tags',
                api_endpoint: '/questions/mass-clear-tags',
                method: 'POST',
                selection_type: 'multiple',
                on_success: 'refresh_grid',
                on_success_config: null,
                position: 12,
                is_active: 1,
                created_at: new Date(),
                updated_at: new Date()
            }
        ]);
    },

    down: async (queryInterface, Sequelize) => {
        const massactions = await queryInterface.sequelize.query(
            `SELECT massaction_id FROM entity_massaction WHERE entity_id = 29 AND action_code = 'clear_tags'`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        const massactionIds = massactions.map(m => m.massaction_id);
        if (massactionIds.length > 0) {
            await queryInterface.bulkDelete('entity_massaction_field', { massaction_id: massactionIds });
            await queryInterface.bulkDelete('entity_massaction', { massaction_id: massactionIds });
        }
    }
};
