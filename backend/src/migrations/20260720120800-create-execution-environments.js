'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // 1. execution_environments
        await queryInterface.createTable('execution_environments', {
            id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                autoIncrement: true,
                primaryKey: true
            },
            runtime_name: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            runtime_code: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true
            },
            runtime_type: {
                type: Sequelize.ENUM('programming_language', 'database', 'scripting', 'shell', 'other'),
                allowNull: false
            },
            judge0_language_id: {
                type: Sequelize.INTEGER,
                allowNull: true
            },
            judge0_language_name: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            monaco_language_id: {
                type: Sequelize.STRING(50),
                allowNull: true
            },
            file_extension: {
                type: Sequelize.STRING(20),
                allowNull: true
            },
            version: {
                type: Sequelize.STRING(100),
                allowNull: true
            },
            supports_stdin: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            supports_function_mode: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 0
            },
            is_supported_in_judge0: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            is_supported_in_monaco: {
                type: Sequelize.TINYINT(1),
                allowNull: true,
                defaultValue: 1
            },
            is_working: {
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
            },
            execution_engine: {
                type: Sequelize.STRING(50),
                allowNull: false,
                defaultValue: 'judge0'
            },
            execution_api_url: {
                type: Sequelize.STRING(255),
                allowNull: true
            },
            data_type: {
                type: Sequelize.JSON,
                allowNull: true
            }
        });

        // 2. Add foreign key to question_coding_map
        await queryInterface.addConstraint('question_coding_map', {
            fields: ['execution_environment_id'],
            type: 'foreign key',
            name: 'question_coding_map_ibfk_2',
            references: {
                table: 'execution_environments',
                field: 'id'
            },
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.removeConstraint('question_coding_map', 'question_coding_map_ibfk_2');
        await queryInterface.dropTable('execution_environments');
    }
};
