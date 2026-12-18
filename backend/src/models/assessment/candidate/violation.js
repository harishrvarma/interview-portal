'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidateViolation = sequelize.define('AssessmentCandidateViolation', {
        candidate_violation_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        candidate_paper_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false
        },
        violation_type_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false
        },
        violation_data: {
            type: DataTypes.JSON,
            allowNull: true
        }
    }, {
        tableName: 'assessment_candidate_violation',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    AssessmentCandidateViolation.associate = models => {
        AssessmentCandidateViolation.belongsTo(models.AssessmentCandidatePaper, {
            foreignKey: 'candidate_paper_id',
            as: 'candidatePaper'
        });
        AssessmentCandidateViolation.belongsTo(models.AssessmentViolationType, {
            foreignKey: 'violation_type_id',
            as: 'violationType'
        });
    };

    return AssessmentCandidateViolation;
};
