'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentService = sequelize.define('AssessmentService', {
        service_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        service_code: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true
        },
        service_name: {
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
        tableName: 'assessment_service',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AssessmentService.associate = models => {
        AssessmentService.belongsToMany(models.AssessmentViolationType, {
            through: models.AssessmentServiceViolationMap,
            foreignKey: 'service_id',
            otherKey: 'violation_type_id',
            as: 'violationTypes'
        });
    };

    return AssessmentService;
};
