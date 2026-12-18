'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            // 1. Remove 'name' column from 'entity_column' table for 'question_policy' entity
            await queryInterface.sequelize.query(
                `DELETE FROM entity_column 
                 WHERE code = 'name' 
                 AND entity_id IN (SELECT entity_id FROM entity WHERE entity_code = 'question_policy')`,
                { transaction }
            );

            // 2. Drop 'name' column from 'question_policy' table
            await queryInterface.removeColumn('question_policy', 'name', { transaction });

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    },

    down: async (queryInterface, Sequelize) => {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            // Add 'name' column back to 'question_policy' table
            await queryInterface.addColumn('question_policy', 'name', {
                type: Sequelize.STRING(150),
                allowNull: true
            }, { transaction });

            // Re-insert 'name' column in 'entity_column'
            const [entities] = await queryInterface.sequelize.query(
                `SELECT entity_id FROM entity WHERE entity_code = 'question_policy'`,
                { transaction }
            );
            if (entities.length > 0) {
                const entityId = entities[0].entity_id;
                const [groups] = await queryInterface.sequelize.query(
                    `SELECT group_id FROM entity_column_group WHERE entity_id = ${entityId} AND group_code = 'general' LIMIT 1`,
                    { transaction }
                );
                if (groups.length > 0) {
                    const groupId = groups[0].group_id;
                    await queryInterface.sequelize.query(
                        `INSERT INTO entity_column (group_id, entity_id, code, name, filter_component, ref_code, position, is_default_checked, is_enabled, is_static, alignment, is_sortable, is_filtrable, created_at, updated_at)
                         VALUES (${groupId}, ${entityId}, 'name', 'Policy Name', 'text', NULL, 2.00, 1, 1, 1, 'Left', 1, 1, NOW(), NOW())`,
                        { transaction }
                    );
                }
            }

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
};
