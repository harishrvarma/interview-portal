'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentServiceViolationMap = sequelize.define('AssessmentServiceViolationMap', {
        service_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false,
            primaryKey: true
        },
        violation_type_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false,
            primaryKey: true
        }
    }, {
        tableName: 'assessment_service_violation_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    AssessmentServiceViolationMap.associate = models => {
        AssessmentServiceViolationMap.belongsTo(models.AssessmentService, {
            foreignKey: 'service_id',
            as: 'service'
        });
        AssessmentServiceViolationMap.belongsTo(models.AssessmentViolationType, {
            foreignKey: 'violation_type_id',
            as: 'violationType'
        });
    };

    return AssessmentServiceViolationMap;
};
