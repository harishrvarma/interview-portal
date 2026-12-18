'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. admin_role
        await queryInterface.createTable('admin_role', {
            role_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
            }
        });

        // 2. admin
        await queryInterface.createTable('admin', {
            id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            first_name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            last_name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            email: {
                type: Sequelize.STRING(255),
                allowNull: false,
                unique: true
            },
            password: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            status: {
                type: Sequelize.TINYINT,
                allowNull: false,
                defaultValue: 1
            },
            role_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'admin_role',
                    key: 'role_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            last_login_date: {
                type: Sequelize.DATE,
                allowNull: true
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
            },
            deleted_at: {
                type: Sequelize.DATE,
                allowNull: true
            }
        });

        // 3. admin_resource
        await queryInterface.createTable('admin_resource', {
            resource_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            parent_resource_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            method: {
                type: Sequelize.STRING(10),
                allowNull: true
            },
            route: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: false,
                defaultValue: 0.00
            },
            is_active: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            path_ids: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            level_depth: {
                type: Sequelize.INTEGER,
                allowNull: true,
                defaultValue: 0
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
            }
        });

        // 4. admin_token
        await queryInterface.createTable('admin_token', {
            token_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            admin_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'admin',
                    key: 'id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            access_token: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            refresh_token: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            expires_at: {
                type: Sequelize.DATE,
                allowNull: false
            },
            refresh_expires_at: {
                type: Sequelize.DATE,
                allowNull: false
            },
            is_active: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
            }
        });

        // Add foreign key constraint for self-referencing admin_resource.parent_resource_id
        await queryInterface.addConstraint('admin_resource', {
            fields: ['parent_resource_id'],
            type: 'foreign key',
            name: 'fk_admin_resource_parent_resource',
            references: {
                table: 'admin_resource',
                field: 'resource_id'
            },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.removeConstraint('admin_resource', 'fk_admin_resource_parent_resource');
        await queryInterface.dropTable('admin_token');
        await queryInterface.dropTable('admin_resource');
        await queryInterface.dropTable('admin');
        await queryInterface.dropTable('admin_role');
    }
};
