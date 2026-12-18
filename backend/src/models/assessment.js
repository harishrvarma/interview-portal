'use strict';

module.exports = (sequelize, DataTypes) => {
    const Assessment = sequelize.define('Assessment', {
        assessment_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        template_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        assessment_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        assessment_type_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        max_attempts: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        registration_required: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        registration_url_key: {
            type: DataTypes.STRING(150),
            allowNull: true,
            unique: true
        },
        registration_start_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        registration_end_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        assessment_status_id: {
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
        tableName: 'assessment',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    Assessment.associate = models => {
        Assessment.belongsTo(models.AssessmentType, {
            foreignKey: 'assessment_type_id',
            as: 'type'
        });
        Assessment.belongsTo(models.AssessmentTemplate, {
            foreignKey: 'template_id',
            as: 'template'
        });
        Assessment.belongsTo(models.Admin, {
            foreignKey: 'created_by_id',
            as: 'creator'
        });
        Assessment.belongsTo(models.Admin, {
            foreignKey: 'approved_by_id',
            as: 'approver'
        });
        Assessment.belongsTo(models.AssessmentStatus, {
            foreignKey: 'assessment_status_id',
            as: 'status'
        });
        Assessment.hasMany(models.AssessmentCandidate, {
            foreignKey: 'assessment_id',
            as: 'candidates'
        });
        Assessment.hasMany(models.AssessmentCandidatePaper, {
            foreignKey: 'assessment_id',
            as: 'candidatePapers'
        });
        Assessment.hasMany(models.AssessmentPaper, {
            foreignKey: 'assessment_id',
            as: 'papers'
        });
        Assessment.hasMany(models.AssessmentCategoryMap, {
            foreignKey: 'assessment_id',
            as: 'categoryMaps'
        });
        Assessment.hasMany(models.AssessmentCollegeMap, {
            foreignKey: 'assessment_id',
            as: 'collegeMaps'
        });
        Assessment.hasMany(models.AssessmentDesignationMap, {
            foreignKey: 'assessment_id',
            as: 'designationMaps'
        });
        Assessment.hasMany(models.AssessmentCourseMap, {
            foreignKey: 'assessment_id',
            as: 'courseMaps'
        });
        Assessment.hasMany(models.AssessmentBranchMap, {
            foreignKey: 'assessment_id',
            as: 'branchMaps'
        });
    };

    return Assessment;
};
