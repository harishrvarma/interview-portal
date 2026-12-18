'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidateAnswer = sequelize.define('AssessmentCandidateAnswer', {
        answer_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        candidate_paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        paper_question_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        answer_json: {
            type: DataTypes.JSON,
            allowNull: true
        },
        answer_text: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        compiler_output: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        assigned_marks: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        negative_marks: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        obtained_marks: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        evaluator_type: {
            type: DataTypes.STRING(30),
            allowNull: true
        },
        is_correct: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: null
        },
        visited: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        },
        mark_as_review: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        },
        position: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null
        },
        answered_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        evaluated_at: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        tableName: 'assessment_candidate_answer',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    AssessmentCandidateAnswer.associate = models => {
        AssessmentCandidateAnswer.belongsTo(models.AssessmentCandidatePaper, {
            foreignKey: 'candidate_paper_id',
            as: 'candidatePaper'
        });
        AssessmentCandidateAnswer.belongsTo(models.QuestionPaperQuestion, {
            foreignKey: 'paper_question_id',
            as: 'paperQuestion'
        });
        AssessmentCandidateAnswer.hasMany(models.AssessmentCandidateAnswerSection, {
            foreignKey: 'answer_id',
            as: 'answerSections'
        });
    };

    return AssessmentCandidateAnswer;
};
