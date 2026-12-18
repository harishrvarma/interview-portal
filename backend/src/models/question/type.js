'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionType = sequelize.define('QuestionType', {
        question_type_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        type_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        type_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        input_component: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        evaluator_engine: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        max_options_allowed: {
            type: DataTypes.SMALLINT,
            allowNull: true
        },
        config_schema_json: {
            type: DataTypes.JSON,
            allowNull: true
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        status: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 1
        }
    }, {
        tableName: 'question_type',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionType.associate = models => {
        QuestionType.hasMany(models.Question, {
            foreignKey: 'question_type_id',
            as: 'questions'
        });
        QuestionType.hasMany(models.QuestionPolicyRule, {
            foreignKey: 'question_type_id',
            as: 'policyRules'
        });
    };

    return QuestionType;
};
