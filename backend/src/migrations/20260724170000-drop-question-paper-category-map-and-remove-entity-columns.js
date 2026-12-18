'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. Drop table question_paper_category_map if it exists
        await queryInterface.dropTable('question_paper_category_map').catch(() => { });

        // 2. Clean up entity_column records for question_paper entity
        const [entityRows] = await queryInterface.sequelize.query(
            `SELECT entity_id FROM entity WHERE entity_code = 'question_paper' LIMIT 1`
        );

        if (entityRows && entityRows.length > 0) {
            const entityId = entityRows[0].entity_id;
            await queryInterface.sequelize.query(
                `DELETE FROM entity_column WHERE entity_id = ${entityId} AND code IN ('category_id')`
            );
        }
    },

    down: async (queryInterface, Sequelize) => {
        // Re-create question_paper_category_map if needed in rollback
        await queryInterface.createTable('question_paper_category_map', {
            paper_category_id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },
            paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false
            },
            category_id: {
                type: Sequelize.INTEGER,
                allowNull: false
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: true
            }
        });
    }
};
