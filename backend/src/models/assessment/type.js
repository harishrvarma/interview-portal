'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentType = sequelize.define('AssessmentType', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        type_code: {
            type: DataTypes.STRING(30),
            allowNull: false,
            unique: true
        },
        display_label: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        }
    }, {
        tableName: 'assessment_type',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AssessmentType.associate = models => {
        AssessmentType.hasMany(models.Assessment, {
            foreignKey: 'assessment_type_id',
            as: 'assessments'
        });
        AssessmentType.hasMany(models.AssessmentTemplate, {
            foreignKey: 'assessment_type_id',
            as: 'templates'
        });
    };

    return AssessmentType;
};
