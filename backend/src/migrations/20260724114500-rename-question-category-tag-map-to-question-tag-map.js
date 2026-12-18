'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.renameTable('question_category_tag_map', 'question_tag_map');
        await queryInterface.removeColumn('question_tag_map', 'category_id');
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.addColumn('question_tag_map', 'category_id', {
            type: Sequelize.INTEGER,
            allowNull: true,
            references: {
                model: 'category',
                key: 'category_id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        await queryInterface.renameTable('question_tag_map', 'question_category_tag_map');
    }
};
