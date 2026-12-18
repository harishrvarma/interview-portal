'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionPolicyRule = sequelize.define('QuestionPolicyRule', {
        rule_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        policy_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        section_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        category_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        question_type_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        difficulty_status_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        question_count: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        }
    }, {
        tableName: 'question_policy_rule',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionPolicyRule.associate = models => {
        QuestionPolicyRule.belongsTo(models.QuestionPolicy, {
            foreignKey: 'policy_id',
            as: 'policy'
        });
        QuestionPolicyRule.belongsTo(models.QuestionPolicySection, {
            foreignKey: 'section_id',
            as: 'section'
        });
        QuestionPolicyRule.belongsTo(models.Category, {
            foreignKey: 'category_id',
            as: 'category'
        });
        QuestionPolicyRule.belongsTo(models.QuestionType, {
            foreignKey: 'question_type_id',
            as: 'questionType'
        });
        QuestionPolicyRule.belongsTo(models.DifficultyStatus, {
            foreignKey: 'difficulty_status_id',
            as: 'difficultyStatus'
        });
    };

    return QuestionPolicyRule;
};
