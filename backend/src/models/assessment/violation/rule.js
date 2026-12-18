'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentViolationRule = sequelize.define('AssessmentViolationRule', {
        violation_rule_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        violation_type_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false
        },
        warning_threshold: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true
        },
        lock_threshold: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true
        },
        auto_submit_threshold: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true
        }
    }, {
        tableName: 'assessment_violation_rule',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AssessmentViolationRule.associate = models => {
        AssessmentViolationRule.belongsTo(models.Assessment, {
            foreignKey: 'assessment_id',
            as: 'assessment'
        });
        AssessmentViolationRule.belongsTo(models.AssessmentViolationType, {
            foreignKey: 'violation_type_id',
            as: 'violationType'
        });
    };

    return AssessmentViolationRule;
};
