'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidateStatus = sequelize.define('AssessmentCandidateStatus', {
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
        allow_exam_entry: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: false,
            defaultValue: 0.00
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
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW
        }
    }, {
        tableName: 'assessment_candidate_status',
        underscored: true,
        timestamps: false
    });

    AssessmentCandidateStatus.associate = models => {
        AssessmentCandidateStatus.hasMany(models.AssessmentCandidate, {
            foreignKey: 'status_id',
            as: 'assessmentCandidates'
        });
    };

    return AssessmentCandidateStatus;
};
