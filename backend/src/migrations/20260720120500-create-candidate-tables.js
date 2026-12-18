'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. candidate_status
        await queryInterface.createTable('candidate_status', {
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

        // 2. candidate_type
        await queryInterface.createTable('candidate_type', {
            candidate_type_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            candidate_type_code: {
                type: Sequelize.STRING(30),
                allowNull: false,
                unique: true
            },
            candidate_type_name: {
                type: Sequelize.STRING(50),
                allowNull: false
            },
            description: {
                type: Sequelize.STRING(255),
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

        // 3. candidate
        await queryInterface.createTable('candidate', {
            candidate_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            candidate_type_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'candidate_type',
                    key: 'candidate_type_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            first_name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            middle_name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            surname: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            email: {
                type: Sequelize.STRING(150),
                allowNull: false,
                unique: true
            },
            mobile_number: {
                type: Sequelize.STRING(10),
                allowNull: false
            },
            alternate_mobile_number: {
                type: Sequelize.STRING(10),
                allowNull: true
            },
            gender: {
                type: Sequelize.STRING(20),
                allowNull: true
            },
            dob: {
                type: Sequelize.DATEONLY,
                allowNull: true
            },
            linkedin_url: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            github_url: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            portfolio_url: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            resume_file_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'file_store',
                    key: 'file_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            profile_photo_file_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'file_store',
                    key: 'file_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            status: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            registration_source: {
                type: Sequelize.STRING(30),
                allowNull: true
            },
            draft_token: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            last_access_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            allowed_access_minute: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 30
            },
            candidate_status_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 1,
                references: {
                    model: 'candidate_status',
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
            password: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            is_archived: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            }
        });

        // 4. candidate_campus
        await queryInterface.createTable('candidate_campus', {
            candidate_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                primaryKey: true,
                references: {
                    model: 'candidate',
                    key: 'candidate_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            college_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'college',
                    key: 'college_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            course_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'college_course',
                    key: 'course_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            branch_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'college_course_branch',
                    key: 'branch_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            graduation_year: {
                type: Sequelize.SMALLINT,
                allowNull: true
            },
            current_semester: {
                type: Sequelize.SMALLINT,
                allowNull: true
            },
            education_board: {
                type: Sequelize.ENUM('GSEB', 'CBSE'),
                allowNull: true
            },
            ssc_percentage: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            ssc_percentage_percentile: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            hsc_percentage: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            cgpa_score: {
                type: Sequelize.DECIMAL(4, 2),
                allowNull: true
            },
            ssc_percentile: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            hsc_percentile: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            hsc_stream: {
                type: Sequelize.STRING(30),
                allowNull: true
            },
            physics_marks: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            chemistry_marks: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            maths_marks: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            diploma_percentage: {
                type: Sequelize.DECIMAL(5, 2),
                allowNull: true
            },
            jee_percentile: {
                type: Sequelize.DECIMAL(10, 7),
                allowNull: true
            },
            gujcet_percentile: {
                type: Sequelize.DECIMAL(10, 7),
                allowNull: true
            },
            current_backlog_count: {
                type: Sequelize.SMALLINT,
                allowNull: true,
                defaultValue: 0
            },
            interested_designation_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'designation',
                    key: 'designation_id'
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
            }
        });

        // 5. candidate_category_map
        await queryInterface.createTable('candidate_category_map', {
            category_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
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
            is_primary: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            assigned_at: {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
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

        // 6. candidate_external
        await queryInterface.createTable('candidate_external', {
            candidate_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                primaryKey: true,
                references: {
                    model: 'candidate',
                    key: 'candidate_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            total_experience: {
                type: Sequelize.DECIMAL(4, 1),
                allowNull: false
            },
            current_company: {
                type: Sequelize.STRING(150),
                allowNull: true
            },
            current_designation: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            notice_period_days: {
                type: Sequelize.SMALLINT,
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

        // 7. candidate_internal
        await queryInterface.createTable('candidate_internal', {
            candidate_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                primaryKey: true,
                references: {
                    model: 'candidate',
                    key: 'candidate_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            employee_code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true
            },
            department_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'department',
                    key: 'department_id'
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
            manager_id: {
                type: Sequelize.INTEGER,
                allowNull: true,
                references: {
                    model: 'candidate',
                    key: 'candidate_id'
                },
                onDelete: 'SET NULL',
                onUpdate: 'CASCADE'
            },
            joining_at: {
                type: Sequelize.DATE,
                allowNull: false
            },
            employment_type: {
                type: Sequelize.STRING(30),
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

        // 8. candidate_token
        await queryInterface.createTable('candidate_token', {
            token_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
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
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.dropTable('candidate_token');
        await queryInterface.dropTable('candidate_internal');
        await queryInterface.dropTable('candidate_external');
        await queryInterface.dropTable('candidate_category_map');
        await queryInterface.dropTable('candidate_campus');
        await queryInterface.dropTable('candidate');
        await queryInterface.dropTable('candidate_type');
        await queryInterface.dropTable('candidate_status');
    }
};
