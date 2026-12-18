'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            await queryInterface.bulkInsert('menu', [{
                parent_id: 70,
                title: "Import Questions",
                menu_type: "LINK",
                route_path: "/admin/questions/import",
                icon_class: "Download",
                position: 1.00,
                is_active: 1,
                level_depth: 2,
                created_at: new Date(),
                updated_at: new Date()
            }], { transaction });

            const [menus] = await queryInterface.sequelize.query(
                `SELECT menu_id FROM menu WHERE parent_id = 70 AND route_path = '/admin/questions/import' LIMIT 1`,
                { transaction }
            );

            if (menus && menus.length > 0) {
                const insertedId = menus[0].menu_id;
                await queryInterface.sequelize.query(
                    `UPDATE menu SET path_ids = '14/70/${insertedId}' WHERE menu_id = ${insertedId}`,
                    { transaction }
                );
            }

            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    },

    down: async (queryInterface, Sequelize) => {
        const transaction = await queryInterface.sequelize.transaction();
        try {
            await queryInterface.bulkDelete('menu', { route_path: "/admin/questions/import" }, { transaction });
            await transaction.commit();
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }
};
