'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentPaper = sequelize.define('AssessmentPaper', {
        assessment_paper_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        url_key: {
            type: DataTypes.STRING(150),
            allowNull: true,
            unique: true
        },
        passing_percentage: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        shuffle_questions: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        shuffle_options: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        negative_marking_enabled: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        },
        negative_mark_percentage: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        auto_submit_on_violation: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        },
        instructions: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        exam_date: {
            type: DataTypes.DATEONLY,
            allowNull: true
        },
        exam_start_time: {
            type: DataTypes.TIME,
            allowNull: true
        },
        exam_end_time: {
            type: DataTypes.TIME,
            allowNull: true
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        evaluated_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        extra_time_minutes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        }
    }, {
        tableName: 'assessment_paper',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    AssessmentPaper.associate = models => {
        AssessmentPaper.belongsTo(models.Assessment, {
            foreignKey: 'assessment_id',
            as: 'assessment'
        });
        AssessmentPaper.belongsTo(models.QuestionPaper, {
            foreignKey: 'paper_id',
            as: 'paper'
        });
        AssessmentPaper.hasMany(models.AssessmentCandidatePaper, {
            foreignKey: 'assessment_paper_id',
            as: 'candidatePapers'
        });
    };

    return AssessmentPaper;
};
