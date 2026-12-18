'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            // 1. Remove column category_type_id from category table
            const tableDescription = await queryInterface.describeTable('category', { transaction });
            if (tableDescription.category_type_id) {
                await queryInterface.removeColumn('category', 'category_type_id', { transaction });
            }

            // 2. Drop category_type table
            await queryInterface.dropTable('category_type', { transaction });

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    },

    down: async (queryInterface, Sequelize) => {
        // Reversion logic if needed
    }
};
