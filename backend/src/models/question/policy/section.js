'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionPolicySection = sequelize.define('QuestionPolicySection', {
        section_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        policy_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(150),
            allowNull: false
        },
        instruction_text: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        max_allowed_minutes: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        fixed_time: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 2
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        }
    }, {
        tableName: 'question_policy_section',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionPolicySection.associate = models => {
        QuestionPolicySection.belongsTo(models.QuestionPolicy, {
            foreignKey: 'policy_id',
            as: 'policy'
        });
        QuestionPolicySection.hasMany(models.QuestionPolicyRule, {
            foreignKey: 'section_id',
            as: 'rules'
        });
        QuestionPolicySection.hasMany(models.QuestionPaperSection, {
            foreignKey: 'policy_section_id',
            as: 'paperSections'
        });
    };

    return QuestionPolicySection;
};
