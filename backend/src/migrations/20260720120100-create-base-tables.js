'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. district
        await queryInterface.createTable('district', {
            district_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            district_name: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true
            }
        });

        // 2. university
        await queryInterface.createTable('university', {
            university_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            university_name: {
                type: Sequelize.STRING(255),
                allowNull: false,
                unique: true
            }
        });

        // 3. menu
        await queryInterface.createTable('menu', {
            menu_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            parent_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            title: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            menu_type: {
                type: Sequelize.ENUM('FOLDER', 'LINK'),
                allowNull: false,
                defaultValue: 'LINK'
            },
            route_path: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            icon_class: {
                type: Sequelize.STRING(100),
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

        // 4. file_store
        await queryInterface.createTable('file_store', {
            file_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            file_name: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            file_path: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            mime_type: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            file_size_bytes: {
                type: Sequelize.BIGINT,
                allowNull: true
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

        // 5. config
        await queryInterface.createTable('config', {
            config_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            parent_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: true
            },
            config_key: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true
            },
            label: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            value: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            config_type: {
                type: Sequelize.ENUM('FOLDER', 'LINK', 'SECTION'),
                allowNull: false,
                defaultValue: 'FOLDER'
            },
            icon: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0.00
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

        // 6. config_field
        await queryInterface.createTable('config_field', {
            config_field_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            config_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                references: {
                    model: 'config',
                    key: 'config_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            config_key: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            label: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            value: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            default_value: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            input_type: {
                type: Sequelize.STRING(50),
                allowNull: false
            },
            is_required: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            },
            position: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0.00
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

        // 7. config_field_option
        await queryInterface.createTable('config_field_option', {
            config_field_option_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            config_field_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                references: {
                    model: 'config_field',
                    key: 'config_field_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            label: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            value: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            position: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0.00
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

        // 8. table_field
        await queryInterface.createTable('table_field', {
            field_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            table_name: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            field_name: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            field_label: {
                type: Sequelize.STRING(150),
                allowNull: false
            },
            ref_code: {
                type: Sequelize.STRING(255),
                allowNull: false,
                unique: true
            },
            data_type: {
                type: Sequelize.STRING(30),
                allowNull: false
            },
            is_configurable: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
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

        // 9. table_field_option
        await queryInterface.createTable('table_field_option', {
            field_option_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            field_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'table_field',
                    key: 'field_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            option_label: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            option_value: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            is_default: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            is_active: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            metadata_json: {
                type: Sequelize.JSON,
                allowNull: true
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

        // 10. department
        await queryInterface.createTable('department', {
            department_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false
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

        // 11. designation
        await queryInterface.createTable('designation', {
            designation_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            is_technical: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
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

        // Add foreign key constraint for self-referencing menu.parent_id
        await queryInterface.addConstraint('menu', {
            fields: ['parent_id'],
            type: 'foreign key',
            name: 'fk_menu_parent_menu',
            references: {
                table: 'menu',
                field: 'menu_id'
            },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });

        // Add foreign key constraint for self-referencing config.parent_id
        await queryInterface.addConstraint('config', {
            fields: ['parent_id'],
            type: 'foreign key',
            name: 'fk_config_parent_config',
            references: {
                table: 'config',
                field: 'config_id'
            },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.removeConstraint('config', 'fk_config_parent_config');
        await queryInterface.removeConstraint('menu', 'fk_menu_parent_menu');
        await queryInterface.dropTable('designation');
        await queryInterface.dropTable('department');
        await queryInterface.dropTable('table_field_option');
        await queryInterface.dropTable('table_field');
        await queryInterface.dropTable('config_field_option');
        await queryInterface.dropTable('config_field');
        await queryInterface.dropTable('config');
        await queryInterface.dropTable('file_store');
        await queryInterface.dropTable('menu');
        await queryInterface.dropTable('university');
        await queryInterface.dropTable('district');
    }
};
