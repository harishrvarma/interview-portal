'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentViolationType = sequelize.define('AssessmentViolationType', {
        violation_type_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        violation_code: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true
        },
        violation_name: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        }
    }, {
        tableName: 'assessment_violation_type',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AssessmentViolationType.associate = models => {
        AssessmentViolationType.hasMany(models.AssessmentViolationRule, {
            foreignKey: 'violation_type_id',
            as: 'violationRules'
        });
        AssessmentViolationType.hasMany(models.AssessmentCandidateViolation, {
            foreignKey: 'violation_type_id',
            as: 'candidateViolations'
        });
        AssessmentViolationType.hasMany(models.AssessmentCandidateViolationSummary, {
            foreignKey: 'violation_type_id',
            as: 'violationSummaries'
        });
        AssessmentViolationType.belongsToMany(models.AssessmentService, {
            through: models.AssessmentServiceViolationMap,
            foreignKey: 'violation_type_id',
            otherKey: 'service_id',
            as: 'services'
        });
    };

    return AssessmentViolationType;
};
