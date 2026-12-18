'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. entity
        await queryInterface.createTable('entity', {
            entity_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            entity_code: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true
            },
            entity_name: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            default_sort_field: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            default_sort_direction: {
                type: Sequelize.ENUM('ASC', 'DESC'),
                allowNull: true,
                defaultValue: 'DESC'
            },
            status: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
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

        // 2. entity_column_group
        await queryInterface.createTable('entity_column_group', {
            group_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            entity_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'entity',
                    key: 'entity_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            group_name: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            group_code: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            position: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0.00
            },
            border_color: {
                type: Sequelize.STRING(20),
                allowNull: true
            },
            bg_color: {
                type: Sequelize.STRING(20),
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

        // 3. entity_column
        await queryInterface.createTable('entity_column', {
            column_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            entity_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'entity',
                    key: 'entity_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            name: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            code: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            group_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            filter_component: {
                type: Sequelize.STRING(50),
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0.00
            },
            is_default_checked: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            is_enabled: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            is_static: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            alignment: {
                type: Sequelize.ENUM('Left', 'Right', 'Center'),
                allowNull: false,
                defaultValue: 'Left'
            },
            ref_code: {
                type: Sequelize.STRING(255),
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
            column_width: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            is_sortable: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            is_filtrable: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            }
        });

        // 4. entity_column_dependency
        await queryInterface.createTable('entity_column_dependency', {
            dependency_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            column_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'entity_column',
                    key: 'column_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            dependent_column_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'entity_column',
                    key: 'column_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            optional: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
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

        // 5. entity_massaction
        await queryInterface.createTable('entity_massaction', {
            massaction_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            entity_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'entity',
                    key: 'entity_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            action_code: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            label: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            api_endpoint: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            method: {
                type: Sequelize.ENUM('POST', 'PUT', 'PATCH', 'DELETE'),
                allowNull: true,
                defaultValue: 'POST'
            },
            selection_type: {
                type: Sequelize.ENUM('multiple', 'single', 'none'),
                allowNull: false,
                defaultValue: 'multiple'
            },
            on_success: {
                type: Sequelize.ENUM('refresh_grid', 'redirect', 'modal', 'none'),
                allowNull: false,
                defaultValue: 'refresh_grid'
            },
            on_success_config: {
                type: Sequelize.JSON,
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0.00
            },
            is_active: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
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

        // 6. entity_massaction_field
        await queryInterface.createTable('entity_massaction_field', {
            field_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            massaction_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'entity_massaction',
                    key: 'massaction_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            parent_field_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'entity_massaction_field',
                    key: 'field_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            parent_option_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            field_name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            label: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            field_type: {
                type: Sequelize.ENUM('text', 'select', 'multiselect'),
                allowNull: false
            },
            placeholder: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            is_required: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            source_type: {
                type: Sequelize.ENUM('static', 'api'),
                allowNull: true
            },
            option_api: {
                type: Sequelize.STRING(255),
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

        // 7. entity_massaction_field_option
        await queryInterface.createTable('entity_massaction_field_option', {
            option_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            field_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'entity_massaction_field',
                    key: 'field_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            option_label: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            option_value: {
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

        // Add parent_option_id constraint to entity_massaction_field now that option table is created
        await queryInterface.addConstraint('entity_massaction_field', {
            fields: ['parent_option_id'],
            type: 'foreign key',
            name: 'fk_massaction_fields_parent_option_id',
            references: {
                table: 'entity_massaction_field_option',
                field: 'option_id'
            },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });

        // 8. entity_view
        await queryInterface.createTable('entity_view', {
            view_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            entity_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'entity',
                    key: 'entity_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            view_code: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            label: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            render_mode: {
                type: Sequelize.ENUM('page', 'modal'),
                allowNull: true,
                defaultValue: 'page'
            },
            position: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0.00
            },
            is_active: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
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

        // 9. entity_view_tab
        await queryInterface.createTable('entity_view_tab', {
            tab_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            view_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'entity_view',
                    key: 'view_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            tab_code: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            label: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            component_name: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0.00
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

        // Indexes
        await queryInterface.addIndex('entity_column', ['entity_id', 'code'], {
            unique: true,
            name: 'uq_entity_column_entity_code'
        });
        await queryInterface.addIndex('entity_column_group', ['entity_id', 'group_code'], {
            unique: true,
            name: 'uq_column_group_entity_code'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.dropTable('entity_view_tab');
        await queryInterface.dropTable('entity_view');
        await queryInterface.removeConstraint('entity_massaction_field', 'fk_massaction_fields_parent_option_id');
        await queryInterface.dropTable('entity_massaction_field_option');
        await queryInterface.dropTable('entity_massaction_field');
        await queryInterface.dropTable('entity_massaction');
        await queryInterface.dropTable('entity_column_dependency');
        await queryInterface.dropTable('entity_column');
        await queryInterface.dropTable('entity_column_group');
        await queryInterface.dropTable('entity');
    }
};
