'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidatePaperRule = sequelize.define('AssessmentCandidatePaperRule', {
        rule_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        paper_timeframe_code: {
            type: DataTypes.STRING(30),
            allowNull: false
        },
        candidate_paper_status_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        assessment_status_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        allow_entry: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        can_modify_answers: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        ui_severity_code: {
            type: DataTypes.ENUM('info', 'success', 'warning', 'error'),
            allowNull: false,
            defaultValue: 'warning'
        },
        display_title: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        display_sub_message: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        bgcolor: {
            type: DataTypes.STRING(20),
            allowNull: true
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
        tableName: 'assessment_candidate_paper_rule',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AssessmentCandidatePaperRule.associate = models => {
        AssessmentCandidatePaperRule.belongsTo(models.AssessmentCandidatePaperStatus, {
            foreignKey: 'candidate_paper_status_id',
            as: 'paperStatus'
        });
        AssessmentCandidatePaperRule.belongsTo(models.AssessmentStatus, {
            foreignKey: 'assessment_status_id',
            as: 'assessmentStatus'
        });
    };

    return AssessmentCandidatePaperRule;
};
