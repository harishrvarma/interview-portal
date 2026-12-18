'use strict';

module.exports = (sequelize, DataTypes) => {
    const ExecutionEnvironment = sequelize.define('ExecutionEnvironment', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        runtime_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        runtime_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        runtime_type: {
            type: DataTypes.ENUM(
                'programming_language',
                'database',
                'scripting',
                'shell',
                'other'
            ),
            allowNull: false
        },
        judge0_language_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null
        },
        judge0_language_name: {
            type: DataTypes.STRING(255),
            allowNull: true,
            defaultValue: null
        },
        monaco_language_id: {
            type: DataTypes.STRING(50),
            allowNull: true,
            defaultValue: null
        },
        file_extension: {
            type: DataTypes.STRING(20),
            allowNull: true
        },
        version: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        supports_stdin: {
            type: DataTypes.TINYINT,
            allowNull: true,
            defaultValue: 1
        },
        supports_function_mode: {
            type: DataTypes.TINYINT,
            allowNull: true,
            defaultValue: 0
        },
        is_supported_in_judge0: {
            type: DataTypes.TINYINT,
            allowNull: true,
            defaultValue: 1
        },
        is_supported_in_monaco: {
            type: DataTypes.TINYINT,
            allowNull: true,
            defaultValue: 1
        },
        is_working: {
            type: DataTypes.TINYINT,
            allowNull: true,
            defaultValue: 0
        },
        is_active: {
            type: DataTypes.TINYINT,
            allowNull: true,
            defaultValue: 1
        },
        execution_engine: {
            type: DataTypes.STRING(50),
            allowNull: false,
            defaultValue: 'judge0'
        },
        execution_api_url: {
            type: DataTypes.STRING(255),
            allowNull: true,
            defaultValue: null
        },
        data_type: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: null
        }
    }, {
        tableName: 'execution_environments',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return ExecutionEnvironment;
};
