'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidateResult = sequelize.define('AssessmentCandidateResult', {
        result_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        candidate_paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: true
        },
        total_questions: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        attempted_questions: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        correct_answers: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        wrong_answers: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        skipped_questions: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        total_marks: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true
        },
        obtained_marks: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true
        },
        negative_marks: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true
        },
        percentage: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        percentile_rank: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        final_result: {
            type: DataTypes.TINYINT,
            allowNull: true
        },
        evaluated_by_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        evaluated_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        remarks: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        status_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1
        }
    }, {
        tableName: 'assessment_candidate_result',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    AssessmentCandidateResult.associate = models => {
        AssessmentCandidateResult.belongsTo(models.AssessmentCandidatePaper, {
            foreignKey: 'candidate_paper_id',
            as: 'candidatePaper'
        });
        AssessmentCandidateResult.belongsTo(models.Admin, {
            foreignKey: 'evaluated_by_id',
            as: 'evaluator'
        });
        AssessmentCandidateResult.belongsTo(models.AssessmentCandidateResultStatus, {
            foreignKey: 'status_id',
            as: 'status'
        });
    };

    return AssessmentCandidateResult;
};
