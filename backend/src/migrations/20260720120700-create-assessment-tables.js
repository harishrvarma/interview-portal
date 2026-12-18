'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. assessment_status
        await queryInterface.createTable('assessment_status', {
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
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
            },
            position: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: false,
                defaultValue: 0.00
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

        // 2. assessment_type
        await queryInterface.createTable('assessment_type', {
            id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            type_code: {
                type: Sequelize.STRING(30),
                allowNull: false,
                unique: true
            },
            display_label: {
                type: Sequelize.STRING(50),
                allowNull: false
            },
            description: {
                type: Sequelize.STRING(255),
                allowNull: true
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

        // 3. assessment_template
        await queryInterface.createTable('assessment_template', {
            template_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            template_code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true
            },
            title: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            default_duration_minutes: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            default_passing_percentage: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            default_shuffle_questions: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            default_shuffle_options: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            default_negative_marking_enabled: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            default_negative_mark_percentage: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            default_auto_submit_on_violation: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            default_allow_resume_attempt: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            default_registration_required: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            default_instructions: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            default_status: {
                type: Sequelize.STRING(30),
                allowNull: true,
                defaultValue: 'DRAFT'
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
            assessment_type_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'assessment_type',
                    key: 'id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            }
        });

        // 4. assessment_template_category_map
        await queryInterface.createTable('assessment_template_category_map', {
            category_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            template_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_template',
                    key: 'template_id'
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
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // 5. assessment_template_designation_map
        await queryInterface.createTable('assessment_template_designation_map', {
            designation_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            template_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_template',
                    key: 'template_id'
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
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // 6. assessment
        await queryInterface.createTable('assessment', {
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            template_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'assessment_template',
                    key: 'template_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            assessment_code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true
            },
            title: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            max_attempts: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            registration_required: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            registration_url_key: {
                type: Sequelize.STRING(150),
                allowNull: true,
                unique: true
            },
            registration_start_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            registration_end_at: {
                type: Sequelize.DATE,
                allowNull: true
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
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            assessment_status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 1,
                references: {
                    model: 'assessment_status',
                    key: 'status_id'
                },
                onDelete: 'CASCADE',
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
            assessment_type_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'assessment_type',
                    key: 'id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            is_archived: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            }
        });

        // 7. assessment_status_rule
        await queryInterface.createTable('assessment_status_rule', {
            status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_status_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'assessment_status',
                    key: 'status_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            assessment_timeframe: {
                type: Sequelize.ENUM('FUTURE', 'PRESENT', 'PAST'),
                allowNull: true
            },
            paper_timeframe: {
                type: Sequelize.ENUM('FUTURE', 'PRESENT', 'PAST'),
                allowNull: true
            },
            display_label: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            configured_type: {
                type: Sequelize.ENUM('Proper', 'Misconfigured'),
                allowNull: true
            },
            description: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            bgcolor: {
                type: Sequelize.STRING(30),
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

        // 8. assessment_branch_map
        await queryInterface.createTable('assessment_branch_map', {
            branch_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment',
                    key: 'assessment_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            branch_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'college_course_branch',
                    key: 'branch_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // 9. assessment_category_map
        await queryInterface.createTable('assessment_category_map', {
            category_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment',
                    key: 'assessment_id'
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
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // 10. assessment_college_map
        await queryInterface.createTable('assessment_college_map', {
            collage_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment',
                    key: 'assessment_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            college_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'college',
                    key: 'college_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // 11. assessment_course_map
        await queryInterface.createTable('assessment_course_map', {
            course_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment',
                    key: 'assessment_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            course_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'college_course',
                    key: 'course_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // 12. assessment_designation_map
        await queryInterface.createTable('assessment_designation_map', {
            designation_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment',
                    key: 'assessment_id'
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
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // 13. assessment_paper
        await queryInterface.createTable('assessment_paper', {
            assessment_paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment',
                    key: 'assessment_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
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
            url_key: {
                type: Sequelize.STRING(150),
                allowNull: true,
                unique: true
            },
            passing_percentage: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            shuffle_questions: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            shuffle_options: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            negative_marking_enabled: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            negative_mark_percentage: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            auto_submit_on_violation: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            instructions: {
                type: Sequelize.TEXT,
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
            evaluated_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            exam_date: {
                type: Sequelize.DATEONLY,
                allowNull: true
            },
            exam_start_time: {
                type: Sequelize.TIME,
                allowNull: true
            },
            exam_end_time: {
                type: Sequelize.TIME,
                allowNull: true
            }
        });

        // 14. assessment_service
        await queryInterface.createTable('assessment_service', {
            service_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            service_code: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true
            },
            service_name: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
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

        // 15. assessment_violation_type
        await queryInterface.createTable('assessment_violation_type', {
            violation_type_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            violation_code: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true
            },
            violation_name: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true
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

        // 16. assessment_service_violation_map
        await queryInterface.createTable('assessment_service_violation_map', {
            service_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                primaryKey: true,
                references: {
                    model: 'assessment_service',
                    key: 'service_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            violation_type_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                primaryKey: true,
                references: {
                    model: 'assessment_violation_type',
                    key: 'violation_type_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // 17. assessment_violation_rule
        await queryInterface.createTable('assessment_violation_rule', {
            violation_rule_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'assessment',
                    key: 'assessment_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            violation_type_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                references: {
                    model: 'assessment_violation_type',
                    key: 'violation_type_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            warning_threshold: {
                type: Sequelize.INTEGER.UNSIGNED,
                allowNull: true
            },
            lock_threshold: {
                type: Sequelize.INTEGER.UNSIGNED,
                allowNull: true
            },
            auto_submit_threshold: {
                type: Sequelize.INTEGER.UNSIGNED,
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

        // 18. assessment_candidate_status
        await queryInterface.createTable('assessment_candidate_status', {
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
            allow_exam_entry: {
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
                type: Sequelize.DECIMAL(5, 2),
                allowNull: false,
                defaultValue: 0.00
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

        // 19. assessment_candidate
        await queryInterface.createTable('assessment_candidate', {
            assessment_candidate_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment',
                    key: 'assessment_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            candidate_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'candidate',
                    key: 'candidate_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            registration_number: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true
            },
            registration_source: {
                type: Sequelize.STRING(30),
                allowNull: false
            },
            status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
                references: {
                    model: 'assessment_candidate_status',
                    key: 'status_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            registered_at: {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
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

        // 20. assessment_candidate_paper_status
        await queryInterface.createTable('assessment_candidate_paper_status', {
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
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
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

        // 21. assessment_candidate_paper
        await queryInterface.createTable('assessment_candidate_paper', {
            candidate_paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            assessment_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment',
                    key: 'assessment_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            candidate_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'candidate',
                    key: 'candidate_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 1,
                references: {
                    model: 'assessment_candidate_paper_status',
                    key: 'status_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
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
            assessment_candidate_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_candidate',
                    key: 'assessment_candidate_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            assessment_paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_paper',
                    key: 'assessment_paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            attempt_number: {
                type: Sequelize.INTEGER,
                allowNull: false
            },
            started_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            submitted_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            evaluated_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            violation_count: {
                type: Sequelize.INTEGER,
                allowNull: true,
                defaultValue: 0
            },
            last_activity_at: {
                type: Sequelize.DATE,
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
            candidate_start_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            candidate_end_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            extra_time_minutes: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            }
        });

        // 22. assessment_candidate_paper_capture
        await queryInterface.createTable('assessment_candidate_paper_capture', {
            capture_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            candidate_paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_candidate_paper',
                    key: 'candidate_paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            file_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'file_store',
                    key: 'file_id'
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

        // 23. assessment_candidate_paper_rule
        await queryInterface.createTable('assessment_candidate_paper_rule', {
            rule_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            paper_timeframe_code: {
                type: Sequelize.STRING(30),
                allowNull: false
            },
            candidate_paper_status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_candidate_paper_status',
                    key: 'status_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            allow_entry: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            },
            ui_severity_code: {
                type: Sequelize.ENUM('info', 'success', 'warning', 'error'),
                allowNull: false,
                defaultValue: 'warning'
            },
            display_title: {
                type: Sequelize.STRING(255),
                allowNull: false
            },
            display_sub_message: {
                type: Sequelize.TEXT,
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
            },
            assessment_status_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'assessment_status',
                    key: 'status_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            can_modify_answers: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            }
        });

        // 24. assessment_candidate_answer
        await queryInterface.createTable('assessment_candidate_answer', {
            answer_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            candidate_paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_candidate_paper',
                    key: 'candidate_paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            paper_question_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'question_paper_question',
                    key: 'paper_question_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            answer_json: {
                type: Sequelize.JSON,
                allowNull: true
            },
            answer_text: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            compiler_output: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            assigned_marks: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            negative_marks: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            obtained_marks: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            evaluator_type: {
                type: Sequelize.STRING(30),
                allowNull: true
            },
            is_correct: {
                type: Sequelize.TINYINT(1),
                allowNull: true
            },
            answered_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            evaluated_at: {
                type: Sequelize.DATE,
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
            position: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            visited: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            mark_as_review: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            }
        });

        // 25. assessment_candidate_answer_section
        await queryInterface.createTable('assessment_candidate_answer_section', {
            answer_section_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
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
            candidate_paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_candidate_paper',
                    key: 'candidate_paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            current_time: {
                type: Sequelize.DATE,
                allowNull: true
            },
            time_consumed_seconds: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            answer_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'assessment_candidate_answer',
                    key: 'answer_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            is_blocked: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            update_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
            }
        });

        // 26. assessment_candidate_violation
        await queryInterface.createTable('assessment_candidate_violation', {
            candidate_violation_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            candidate_paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_candidate_paper',
                    key: 'candidate_paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            violation_type_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                references: {
                    model: 'assessment_violation_type',
                    key: 'violation_type_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            violation_data: {
                type: Sequelize.JSON,
                allowNull: true
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            }
        });

        // 27. assessment_candidate_violation_summary
        await queryInterface.createTable('assessment_candidate_violation_summary', {
            candidate_violation_summary_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            candidate_paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_candidate_paper',
                    key: 'candidate_paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            violation_type_id: {
                type: Sequelize.BIGINT.UNSIGNED,
                allowNull: false,
                references: {
                    model: 'assessment_violation_type',
                    key: 'violation_type_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            total_count: {
                type: Sequelize.INTEGER.UNSIGNED,
                allowNull: false,
                defaultValue: 0
            },
            first_violation_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            last_violation_at: {
                type: Sequelize.DATE,
                allowNull: true
            }
        });

        // 28. assessment_candidate_result_status
        await queryInterface.createTable('assessment_candidate_result_status', {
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
            next_status_ids: {
                type: Sequelize.JSON,
                allowNull: true
            },
            bgcolor: {
                type: Sequelize.STRING(30),
                allowNull: true
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
            },
            description: {
                type: Sequelize.STRING(255),
                allowNull: true,
                defaultValue: null
            }
        });

        // 29. assessment_candidate_result
        await queryInterface.createTable('assessment_candidate_result', {
            result_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            candidate_paper_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'assessment_candidate_paper',
                    key: 'candidate_paper_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            total_questions: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            attempted_questions: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            correct_answers: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            wrong_answers: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            skipped_questions: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            total_marks: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true
            },
            obtained_marks: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true
            },
            negative_marks: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true
            },
            percentage: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            percentile_rank: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            final_result: {
                type: Sequelize.TINYINT,
                allowNull: true
            },
            evaluated_by_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'admin',
                    key: 'id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            evaluated_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            remarks: {
                type: Sequelize.TEXT,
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
            status_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'assessment_candidate_result_status',
                    key: 'status_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            }
        });

        // Unique indexes / indexes
        await queryInterface.addIndex('assessment_candidate_paper_rule', ['paper_timeframe_code', 'candidate_paper_status_id', 'assessment_status_id'], {
            unique: true,
            name: 'uk_timeframe_status_assessment'
        });
        await queryInterface.addIndex('assessment_candidate_violation_summary', ['candidate_paper_id', 'violation_type_id'], {
            unique: true,
            name: 'uk_candidate_paper_violation'
        });
        await queryInterface.addIndex('assessment_candidate_result', ['candidate_paper_id'], {
            unique: true,
            name: 'uq_assessment_candidate_result_candidate_paper_id'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.dropTable('assessment_candidate_result');
        await queryInterface.dropTable('assessment_candidate_result_status');
        await queryInterface.dropTable('assessment_candidate_violation_summary');
        await queryInterface.dropTable('assessment_candidate_violation');
        await queryInterface.dropTable('assessment_candidate_answer_section');
        await queryInterface.dropTable('assessment_candidate_answer');
        await queryInterface.dropTable('assessment_candidate_paper_rule');
        await queryInterface.dropTable('assessment_candidate_paper_capture');
        await queryInterface.dropTable('assessment_candidate_paper');
        await queryInterface.dropTable('assessment_candidate_paper_status');
        await queryInterface.dropTable('assessment_candidate');
        await queryInterface.dropTable('assessment_candidate_status');
        await queryInterface.dropTable('assessment_violation_rule');
        await queryInterface.dropTable('assessment_service_violation_map');
        await queryInterface.dropTable('assessment_violation_type');
        await queryInterface.dropTable('assessment_service');
        await queryInterface.dropTable('assessment_paper');
        await queryInterface.dropTable('assessment_designation_map');
        await queryInterface.dropTable('assessment_course_map');
        await queryInterface.dropTable('assessment_college_map');
        await queryInterface.dropTable('assessment_category_map');
        await queryInterface.dropTable('assessment_branch_map');
        await queryInterface.dropTable('assessment_status_rule');
        await queryInterface.dropTable('assessment');
        await queryInterface.dropTable('assessment_template_designation_map');
        await queryInterface.dropTable('assessment_template_category_map');
        await queryInterface.dropTable('assessment_template');
        await queryInterface.dropTable('assessment_type');
        await queryInterface.dropTable('assessment_status');
    }
};
