'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidateResultStatus = sequelize.define('AssessmentCandidateResultStatus', {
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
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        }
    }, {
        tableName: 'assessment_candidate_result_status',
        underscored: true,
        timestamps: true
    });

    AssessmentCandidateResultStatus.associate = models => {
        AssessmentCandidateResultStatus.hasMany(models.AssessmentCandidateResult, {
            foreignKey: 'status_id',
            as: 'results'
        });
    };

    return AssessmentCandidateResultStatus;
};
