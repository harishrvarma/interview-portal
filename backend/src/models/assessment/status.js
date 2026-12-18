'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentStatus = sequelize.define('AssessmentStatus', {
        status_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        status_code: {
            type: DataTypes.STRING(30),
            allowNull: false,
            unique: true
        },
        display_label: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        next_status_ids: {
            type: DataTypes.JSON,
            allowNull: true
        },
        bgcolor: {
            type: DataTypes.STRING(30),
            allowNull: true
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: false,
            defaultValue: 0.00
        },
        is_editable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        },
        is_selectable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        },
        is_deletable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        },
        is_default: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        }
    }, {
        tableName: 'assessment_status',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AssessmentStatus.associate = models => {
        AssessmentStatus.hasMany(models.Assessment, {
            foreignKey: 'assessment_status_id',
            as: 'assessments'
        });
        AssessmentStatus.hasMany(models.AssessmentStatusRule, {
            foreignKey: 'assessment_status_id',
            as: 'rules'
        });
    };

    return AssessmentStatus;
};
