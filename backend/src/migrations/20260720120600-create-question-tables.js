'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. difficulty_status
        await queryInterface.createTable('difficulty_status', {
            difficulty_status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true
            },
            display_label: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            position: {
                type: Sequelize.INTEGER,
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
            },
            default_marks: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 1
            },
            bgcolor: {
                type: Sequelize.STRING(30),
                allowNull: true
            },
            default_time: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: false,
                defaultValue: 60.00
            },
            description: {
                type: Sequelize.STRING(255),
                allowNull: true,
                defaultValue: null
            }
        });

        // 2. question_status
        await queryInterface.createTable('question_status', {
            status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            status_code: {
                type: Sequelize.STRING(30),
                allowNull: false,
                unique: true
            },
            display_label: {
                type: Sequelize.STRING(50),
                allowNull: false
            },
            is_editable: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            is_selectable: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            position: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            next_status_ids: {
                type: Sequelize.JSON,
                allowNull: true
            },
            bgcolor: {
                type: Sequelize.STRING(30),
                allowNull: true
            },
            is_deletable: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            description: {
                type: Sequelize.STRING(255),
                allowNull: true,
                defaultValue: null
            }
        });

        // 3. question_type
        await queryInterface.createTable('question_type', {
            question_type_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            type_code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true
            },
            type_name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            input_component: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            evaluator_engine: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            max_options_allowed: {
                type: Sequelize.SMALLINT,
                allowNull: true
            },
            config_schema_json: {
                type: Sequelize.JSON,
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            status: {
                type: Sequelize.TINYINT,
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

        // 4. question
        await queryInterface.createTable('question', {
            question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            parent_question_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            question_code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true
            },
            is_latest_version: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            question_type_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_type',
                    key: 'question_type_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            question_text: {
                type: Sequelize.TEXT('long'),
                allowNull: false
            },
            instruction_text: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            answer_explanation: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            config_json: {
                type: Sequelize.JSON,
                allowNull: true
            },
            source_type: {
                type: Sequelize.STRING(30),
                allowNull: true
            },
            status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 1,
                references: {
                    model: 'question_status',
                    key: 'status_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            created_by_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'admin',
                    key: 'id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            approved_by_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'admin',
                    key: 'id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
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
            difficulty_status_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                defaultValue: 1,
                references: {
                    model: 'difficulty_status',
                    key: 'difficulty_status_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            answer_text: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            is_archived: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            }
        });

        // 5. question_option
        await queryInterface.createTable('question_option', {
            option_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question',
                    key: 'question_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            option_key: {
                type: Sequelize.STRING(10),
                allowNull: true
            },
            option_text: {
                type: Sequelize.TEXT('long'),
                allowNull: true
            },
            is_correct: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            correct_position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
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

        // 6. question_media
        await queryInterface.createTable('question_media', {
            media_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question',
                    key: 'question_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            media_type: {
                type: Sequelize.STRING(30),
                allowNull: false
            },
            file_title: {
                type: Sequelize.STRING(255),
                allowNull: true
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
            position: {
                type: Sequelize.DECIMAL(5, 2),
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

        // 7. question_option_media
        await queryInterface.createTable('question_option_media', {
            media_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            question_option_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_option',
                    key: 'option_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            media_type: {
                type: Sequelize.STRING(50),
                allowNull: false
            },
            file_title: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            file_path: {
                type: Sequelize.STRING(255),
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
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: false,
                defaultValue: 1.00
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false
            },
            update_at: {
                type: Sequelize.DATE,
                allowNull: false
            }
        });

        // 8. question_test_cases
        await queryInterface.createTable('question_test_cases', {
            test_case_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question',
                    key: 'question_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            input_data: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            expected_output: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            is_hidden: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true,
                defaultValue: 1.00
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

        // 9. question_category_map
        await queryInterface.createTable('question_category_map', {
            category_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question',
                    key: 'question_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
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
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            is_primary: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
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

        // 10. question_category_tag_map
        await queryInterface.createTable('question_category_tag_map', {
            tag_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question',
                    key: 'question_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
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
            tag_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'category_tag',
                    key: 'tag_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            is_primary: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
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

        // 11. question_coding_map
        await queryInterface.createTable('question_coding_map', {
            id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question',
                    key: 'question_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            execution_environment_id: {
                type: Sequelize.INTEGER,
                allowNull: false
                // Foreign key constraint to execution_environments will be added in its migration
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

        // 12. question_paper_status
        await queryInterface.createTable('question_paper_status', {
            status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            status_code: {
                type: Sequelize.STRING(30),
                allowNull: false,
                unique: true
            },
            display_label: {
                type: Sequelize.STRING(50),
                allowNull: false
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            next_status_ids: {
                type: Sequelize.JSON,
                allowNull: true
            },
            bgcolor: {
                type: Sequelize.STRING(30),
                allowNull: true
            },
            is_editable: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            is_selectable: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            is_deletable: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            description: {
                type: Sequelize.STRING(255),
                allowNull: true,
                defaultValue: null
            }
        });

        // 13. question_policy
        await queryInterface.createTable('question_policy', {
            policy_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            name: {
                type: Sequelize.STRING(150),
                allowNull: false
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

        // 14. question_policy_section
        await queryInterface.createTable('question_policy_section', {
            section_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            policy_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_policy',
                    key: 'policy_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            name: {
                type: Sequelize.STRING(150),
                allowNull: false
            },
            instruction_text: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            max_allowed_minutes: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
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

        // 15. question_policy_rule
        await queryInterface.createTable('question_policy_rule', {
            rule_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            policy_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_policy',
                    key: 'policy_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            section_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_policy_section',
                    key: 'section_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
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
            question_type_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_type',
                    key: 'question_type_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            question_count: {
                type: Sequelize.INTEGER,
                allowNull: false
            },
            marks_per_question: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            negative_marks: {
                type: Sequelize.DECIMAL(5, 2),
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
            difficulty_status_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'difficulty_status',
                    key: 'difficulty_status_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            }
        });

        // 16. question_paper
        await queryInterface.createTable('question_paper', {
            paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            title: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            policy_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'question_policy',
                    key: 'policy_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            total_marks: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true
            },
            duration_minutes: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 1,
                references: {
                    model: 'question_paper_status',
                    key: 'status_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            created_by_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'admin',
                    key: 'id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            approved_by_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'admin',
                    key: 'id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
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
            difficulty_status_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'difficulty_status',
                    key: 'difficulty_status_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            is_archived: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            }
        });

        // 17. question_paper_section
        await queryInterface.createTable('question_paper_section', {
            paper_section_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_paper',
                    key: 'paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            policy_section_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'question_policy_section',
                    key: 'section_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            name: {
                type: Sequelize.STRING(150),
                allowNull: false
            },
            instruction_text: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            max_allowed_minutes: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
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
            },
            fixed_time: {
                type: Sequelize.TINYINT,
                allowNull: false,
                defaultValue: 2
            }
        });

        // 18. question_paper_question
        await queryInterface.createTable('question_paper_question', {
            paper_question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_paper',
                    key: 'paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            section_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_paper_section',
                    key: 'paper_section_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question',
                    key: 'question_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            is_required: {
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
            assigned_marks: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
                defaultValue: 0.00
            }
        });

        // 19. question_paper_category_map
        await queryInterface.createTable('question_paper_category_map', {
            paper_category_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_paper',
                    key: 'paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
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

        // 20. question_paper_designation_map
        await queryInterface.createTable('question_paper_designation_map', {
            paper_designation_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_paper',
                    key: 'paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            designation_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'designation',
                    key: 'designation_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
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

        // Add foreign key constraint for self-referencing question.parent_question_id
        await queryInterface.addConstraint('question', {
            fields: ['parent_question_id'],
            type: 'foreign key',
            name: 'fk_question_parent_question',
            references: {
                table: 'question',
                field: 'question_id'
            },
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.dropTable('question_paper_designation_map');
        await queryInterface.dropTable('question_paper_category_map');
        await queryInterface.dropTable('question_paper_question');
        await queryInterface.dropTable('question_paper_section');
        await queryInterface.dropTable('question_paper');
        await queryInterface.dropTable('question_policy_rule');
        await queryInterface.dropTable('question_policy_section');
        await queryInterface.dropTable('question_policy');
        await queryInterface.dropTable('question_paper_status');
        await queryInterface.dropTable('question_coding_map');
        await queryInterface.dropTable('question_category_tag_map');
        await queryInterface.dropTable('question_category_map');
        await queryInterface.dropTable('question_test_cases');
        await queryInterface.dropTable('question_option_media');
        await queryInterface.dropTable('question_media');
        await queryInterface.dropTable('question_option');
        await queryInterface.removeConstraint('question', 'fk_question_parent_question');
        await queryInterface.dropTable('question');
        await queryInterface.dropTable('question_type');
        await queryInterface.dropTable('question_status');
        await queryInterface.dropTable('difficulty_status');
    }
};
