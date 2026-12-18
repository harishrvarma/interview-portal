'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionPaperQuestion = sequelize.define('QuestionPaperQuestion', {
        paper_question_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        section_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        question_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        is_required: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        assigned_marks: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00
        }
    }, {
        tableName: 'question_paper_question',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionPaperQuestion.associate = models => {
        QuestionPaperQuestion.belongsTo(models.QuestionPaper, {
            foreignKey: 'paper_id',
            as: 'paper'
        });
        QuestionPaperQuestion.belongsTo(models.QuestionPaperSection, {
            foreignKey: 'section_id',
            as: 'section'
        });
        QuestionPaperQuestion.belongsTo(models.Question, {
            foreignKey: 'question_id',
            as: 'question'
        });
        QuestionPaperQuestion.hasMany(models.AssessmentCandidateAnswer, {
            foreignKey: 'paper_question_id',
            as: 'answers'
        });
    };

    return QuestionPaperQuestion;
};
