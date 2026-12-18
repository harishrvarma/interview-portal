'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidateAnswerSection = sequelize.define('AssessmentCandidateAnswerSection', {
        answer_section_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        section_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        candidate_paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        current_time: {
            type: DataTypes.DATE,
            allowNull: true
        },
        time_consumed_seconds: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        answer_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        is_blocked: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        }
    }, {
        tableName: 'assessment_candidate_answer_section',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    AssessmentCandidateAnswerSection.associate = models => {
        AssessmentCandidateAnswerSection.belongsTo(models.QuestionPaperSection, {
            foreignKey: 'section_id',
            as: 'section'
        });
        AssessmentCandidateAnswerSection.belongsTo(models.AssessmentCandidatePaper, {
            foreignKey: 'candidate_paper_id',
            as: 'candidatePaper'
        });
        AssessmentCandidateAnswerSection.belongsTo(models.AssessmentCandidateAnswer, {
            foreignKey: 'answer_id',
            as: 'answer'
        });
    };

    return AssessmentCandidateAnswerSection;
};
