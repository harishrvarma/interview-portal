'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidatePaperStatus = sequelize.define('AssessmentCandidatePaperStatus', {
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
        }
    }, {
        tableName: 'assessment_candidate_paper_status',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AssessmentCandidatePaperStatus.associate = models => {
        AssessmentCandidatePaperStatus.hasMany(models.AssessmentCandidatePaper, {
            foreignKey: 'status_id',
            as: 'candidatePapers'
        });
        AssessmentCandidatePaperStatus.hasMany(models.AssessmentCandidatePaperRule, {
            foreignKey: 'candidate_paper_status_id',
            as: 'rules'
        });
    };

    return AssessmentCandidatePaperStatus;
};
