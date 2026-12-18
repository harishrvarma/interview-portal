'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentTemplate = sequelize.define('AssessmentTemplate', {
        template_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        template_code: {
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
        default_duration_minutes: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        default_passing_percentage: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        default_shuffle_questions: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        default_shuffle_options: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        default_negative_marking_enabled: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        },
        default_negative_mark_percentage: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        default_auto_submit_on_violation: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        },
        default_allow_resume_attempt: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        default_registration_required: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        default_instructions: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        default_status: {
            type: DataTypes.STRING(30),
            allowNull: true,
            defaultValue: 'DRAFT'
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        }
    }, {
        tableName: 'assessment_template',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    AssessmentTemplate.associate = models => {
        AssessmentTemplate.belongsTo(models.AssessmentType, {
            foreignKey: 'assessment_type_id',
            as: 'type'
        });
        AssessmentTemplate.hasMany(models.Assessment, {
            foreignKey: 'template_id',
            as: 'assessments'
        });
        AssessmentTemplate.hasMany(models.AssessmentTemplateCategoryMap, {
            foreignKey: 'template_id',
            as: 'categoryMaps'
        });
        AssessmentTemplate.hasMany(models.AssessmentTemplateDesignationMap, {
            foreignKey: 'template_id',
            as: 'designationMaps'
        });
    };

    return AssessmentTemplate;
};
