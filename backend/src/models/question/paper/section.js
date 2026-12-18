'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionPaperSection = sequelize.define('QuestionPaperSection', {
        paper_section_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        policy_section_id: {
            type: DataTypes.INTEGER,
            allowNull: true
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
        tableName: 'question_paper_section',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionPaperSection.associate = models => {
        QuestionPaperSection.belongsTo(models.QuestionPaper, {
            foreignKey: 'paper_id',
            as: 'paper'
        });
        QuestionPaperSection.belongsTo(models.QuestionPolicySection, {
            foreignKey: 'policy_section_id',
            as: 'policySection'
        });
        QuestionPaperSection.hasMany(models.QuestionPaperQuestion, {
            foreignKey: 'section_id',
            as: 'paperQuestions'
        });
    };

    return QuestionPaperSection;
};
