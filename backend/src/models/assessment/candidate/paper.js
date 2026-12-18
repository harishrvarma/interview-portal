'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidatePaper = sequelize.define('AssessmentCandidatePaper', {
        candidate_paper_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        candidate_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        assessment_candidate_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        assessment_paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        attempt_number: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        status_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1
        },
        started_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        submitted_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        evaluated_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        violation_count: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0
        },
        last_activity_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        candidate_start_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        candidate_end_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        extra_time_minutes: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0
        }
    }, {
        tableName: 'assessment_candidate_paper',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    AssessmentCandidatePaper.associate = models => {
        AssessmentCandidatePaper.belongsTo(models.Assessment, {
            foreignKey: 'assessment_id',
            as: 'assessment'
        });
        AssessmentCandidatePaper.belongsTo(models.Candidate, {
            foreignKey: 'candidate_id',
            as: 'candidate'
        });
        AssessmentCandidatePaper.belongsTo(models.QuestionPaper, {
            foreignKey: 'paper_id',
            as: 'paper'
        });
        AssessmentCandidatePaper.belongsTo(models.AssessmentCandidate, {
            foreignKey: 'assessment_candidate_id',
            as: 'assessmentCandidate'
        });
        AssessmentCandidatePaper.belongsTo(models.AssessmentPaper, {
            foreignKey: 'assessment_paper_id',
            as: 'assessmentPaper'
        });
        AssessmentCandidatePaper.hasMany(models.AssessmentCandidateAnswer, {
            foreignKey: 'candidate_paper_id',
            as: 'answers'
        });
        AssessmentCandidatePaper.hasOne(models.AssessmentCandidateResult, {
            foreignKey: 'candidate_paper_id',
            as: 'resultMetrics'
        });
        AssessmentCandidatePaper.hasMany(models.AssessmentCandidateAnswerSection, {
            foreignKey: 'candidate_paper_id',
            as: 'answerSections'
        });
        AssessmentCandidatePaper.belongsTo(models.AssessmentCandidatePaperStatus, {
            foreignKey: 'status_id',
            as: 'paperStatus'
        });
        AssessmentCandidatePaper.hasMany(models.AssessmentCandidatePaperCapture, {
            foreignKey: 'candidate_paper_id',
            as: 'captures'
        });
    };

    return AssessmentCandidatePaper;
};
