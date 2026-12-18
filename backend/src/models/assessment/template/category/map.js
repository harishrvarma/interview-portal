'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentTemplateCategoryMap = sequelize.define('AssessmentTemplateCategoryMap', {
        category_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        template_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        category_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'assessment_template_category_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    AssessmentTemplateCategoryMap.associate = models => {
        AssessmentTemplateCategoryMap.belongsTo(models.AssessmentTemplate, {
            foreignKey: 'template_id',
            as: 'template'
        });
        AssessmentTemplateCategoryMap.belongsTo(models.Category, {
            foreignKey: 'category_id',
            as: 'category'
        });
    };

    return AssessmentTemplateCategoryMap;
};
