'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionPaper = sequelize.define('QuestionPaper', {
        paper_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        code: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        policy_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        difficulty_status_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        total_marks: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true
        },
        duration_minutes: {
            type: DataTypes.INTEGER,
            allowNull: true
        },

        status_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1
        },

        created_by_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        approved_by_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        is_archived: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        }
    }, {
        tableName: 'question_paper',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionPaper.associate = models => {
        QuestionPaper.belongsToMany(models.Designation, {
            through: models.QuestionPaperDesignationMap,
            foreignKey: 'paper_id',
            otherKey: 'designation_id',
            as: 'designations'
        });
        QuestionPaper.hasMany(models.QuestionPaperDesignationMap, {
            foreignKey: 'paper_id',
            as: 'paperDesignationMaps'
        });
        QuestionPaper.belongsTo(models.QuestionPolicy, {
            foreignKey: 'policy_id',
            as: 'policy'
        });
        QuestionPaper.belongsTo(models.Admin, {
            foreignKey: 'created_by_id',
            as: 'creator'
        });
        QuestionPaper.belongsTo(models.Admin, {
            foreignKey: 'approved_by_id',
            as: 'approver'
        });
        QuestionPaper.belongsTo(models.QuestionPaperStatus, {
            foreignKey: 'status_id',
            as: 'status'
        });
        QuestionPaper.belongsTo(models.DifficultyStatus, {
            foreignKey: 'difficulty_status_id',
            as: 'difficultyStatus'
        });
        QuestionPaper.hasMany(models.QuestionPaperQuestion, {
            foreignKey: 'paper_id',
            as: 'paperQuestions'
        });
        QuestionPaper.hasMany(models.QuestionPaperSection, {
            foreignKey: 'paper_id',
            as: 'sections'
        });
        QuestionPaper.hasMany(models.AssessmentCandidatePaper, {
            foreignKey: 'paper_id',
            as: 'candidatePapers'
        });
        QuestionPaper.hasMany(models.AssessmentPaper, {
            foreignKey: 'paper_id',
            as: 'assessmentPapers'
        });
    };

    return QuestionPaper;
};
