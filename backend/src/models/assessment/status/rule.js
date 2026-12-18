'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentStatusRule = sequelize.define('AssessmentStatusRule', {
        status_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_status_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        assessment_timeframe: {
            type: DataTypes.ENUM('FUTURE', 'PRESENT', 'PAST'),
            allowNull: true
        },
        paper_timeframe: {
            type: DataTypes.ENUM('FUTURE', 'PRESENT', 'PAST'),
            allowNull: true
        },
        display_label: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        configured_type: {
            type: DataTypes.ENUM('Proper', 'Misconfigured'),
            allowNull: true
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        bgcolor: {
            type: DataTypes.STRING(30),
            allowNull: true
        }
    }, {
        tableName: 'assessment_status_rule',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AssessmentStatusRule.associate = models => {
        AssessmentStatusRule.belongsTo(models.AssessmentStatus, {
            foreignKey: 'assessment_status_id',
            as: 'status'
        });
    };

    return AssessmentStatusRule;
};
