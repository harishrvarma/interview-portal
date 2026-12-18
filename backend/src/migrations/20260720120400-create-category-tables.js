'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. category_type
        await queryInterface.createTable('category_type', {
            category_type_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            category_type: {
                type: Sequelize.STRING(30),
                allowNull: false
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            is_active: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            update_at: {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
            }
        });

        // 2. category
        await queryInterface.createTable('category', {
            category_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            category_type_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'category_type',
                    key: 'category_type_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            parent_category_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            category_name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            level_depth: {
                type: Sequelize.SMALLINT,
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            is_active: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            update_at: {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
            },
            path_ids: {
                type: Sequelize.STRING(255),
                allowNull: true
            }
        });

        // 3. category_tag
        await queryInterface.createTable('category_tag', {
            tag_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            category_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'category',
                    key: 'category_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            is_active: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            update_at: {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
            }
        });

        // Add foreign key constraint for self-referencing category.parent_category_id
        await queryInterface.addConstraint('category', {
            fields: ['parent_category_id'],
            type: 'foreign key',
            name: 'fk_category_parent_category',
            references: {
                table: 'category',
                field: 'category_id'
            },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.removeConstraint('category', 'fk_category_parent_category');
        await queryInterface.dropTable('category_tag');
        await queryInterface.dropTable('category');
        await queryInterface.dropTable('category_type');
    }
};
