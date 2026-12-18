'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidateViolationSummary = sequelize.define('AssessmentCandidateViolationSummary', {
        candidate_violation_summary_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        candidate_paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        violation_type_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false
        },
        total_count: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            defaultValue: 0
        },
        first_violation_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        last_violation_at: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        tableName: 'assessment_candidate_violation_summary',
        underscored: true,
        timestamps: false
    });

    AssessmentCandidateViolationSummary.associate = models => {
        AssessmentCandidateViolationSummary.belongsTo(models.AssessmentCandidatePaper, {
            foreignKey: 'candidate_paper_id',
            as: 'candidatePaper'
        });
        AssessmentCandidateViolationSummary.belongsTo(models.AssessmentViolationType, {
            foreignKey: 'violation_type_id',
            as: 'violationType'
        });
    };

    return AssessmentCandidateViolationSummary;
};
