'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. Rename table category_tag to tag
        await queryInterface.renameTable('category_tag', 'tag');

        // 2. Remove category_id column from tag table
        await queryInterface.removeColumn('tag', 'category_id');

        // 3. Remove category_tags column from entity_column for categories grid (entity_id = 35)
        await queryInterface.bulkDelete('entity_column', {
            code: 'category_tags',
            entity_id: 35
        });
    },

    down: async (queryInterface, Sequelize) => {
        // 1. Restore category_tags column in entity_column for categories grid
        await queryInterface.bulkInsert('entity_column', [{
            column_id: 430,
            entity_id: 35,
            name: "Tags",
            code: "category_tags",
            description: "Count of tags in category",
            group_id: null,
            filter_component: null,
            position: 5,
            is_default_checked: 1,
            is_enabled: 1,
            is_static: 1,
            alignment: "Center",
            ref_code: null,
            created_at: new Date(),
            updated_at: new Date(),
            column_width: null,
            is_sortable: 1,
            is_filtrable: 1
        }]);

        // 2. Add category_id column back to tag table
        await queryInterface.addColumn('tag', 'category_id', {
            type: Sequelize.INTEGER,
            allowNull: true,
            references: {
                model: 'category',
                key: 'category_id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });

        // 3. Rename tag table back to category_tag
        await queryInterface.renameTable('tag', 'category_tag');
    }
};
