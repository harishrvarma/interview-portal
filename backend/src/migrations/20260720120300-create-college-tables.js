'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. college_type
        await queryInterface.createTable('college_type', {
            college_type_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            type_name: {
                type: Sequelize.STRING(150),
                allowNull: false,
                unique: true
            }
        });

        // 2. college
        await queryInterface.createTable('college', {
            college_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            college_type_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'college_type',
                    key: 'college_type_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            university_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'university',
                    key: 'university_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
            },
            district_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                references: {
                    model: 'district',
                    key: 'district_id'
                },
                onDelete: 'CASCADE',
                onUpdate: 'CASCADE'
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
            },
            tuition_fee_details: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            has_boys_hostel: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            },
            has_girls_hostel: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            },
            has_mess: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            },
            has_transportation: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
            },
            remarks: {
                type: Sequelize.TEXT,
                allowNull: true
            }
        });

        // 3. college_course
        await queryInterface.createTable('college_course', {
            course_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            course_code: {
                type: Sequelize.STRING(20),
                allowNull: false,
                unique: true
            },
            display_label: {
                type: Sequelize.STRING(50),
                allowNull: false
            },
            is_postgraduate: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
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

        // 4. college_course_branch
        await queryInterface.createTable('college_course_branch', {
            branch_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            branch_code: {
                type: Sequelize.STRING(20),
                allowNull: false,
                unique: true
            },
            display_label: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            is_core_tech: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 0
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

        // 5. college_branch_seat
        await queryInterface.createTable('college_branch_seat', {
            branch_seat_id: {
                type: Sequelize.BIGINT,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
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
            is_aicte_approved: {
                type: Sequelize.TINYINT(1),
                allowNull: false,
                defaultValue: 1
            },
            intake_2026_27: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            management_seats_gujcet: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            management_seats_jee: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            management_seats_nri: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            gujcet_tfws: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            government_seats_gujcet_total: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_sc: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_sc_ph: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_ews: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_ews_ph: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_st: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_st_ph: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_sebc: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_sebc_ph: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_ds: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_open: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            govt_bifurcation_open_ph: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0
            },
            nba_validity_date: {
                type: Sequelize.DATEONLY,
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

        // 6. college_course_branch_map
        await queryInterface.createTable('college_course_branch_map', {
            branch_map_id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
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

        // Indexes
        await queryInterface.addIndex('college', ['district_id', 'college_type_id', 'university_id'], {
            name: 'idx_college_normalized_lookups'
        });
        await queryInterface.addIndex('college_branch_seat', ['college_id', 'branch_id'], {
            unique: true,
            name: 'uk_college_branch_instance'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.dropTable('college_course_branch_map');
        await queryInterface.dropTable('college_branch_seat');
        await queryInterface.dropTable('college_course_branch');
        await queryInterface.dropTable('college_course');
        await queryInterface.dropTable('college');
        await queryInterface.dropTable('college_type');
    }
};
