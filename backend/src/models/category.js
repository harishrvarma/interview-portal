'use strict';

module.exports = (sequelize, DataTypes) => {
    const Category = sequelize.define('Category', {
        category_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        parent_category_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        category_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        level_depth: {
            type: DataTypes.SMALLINT,
            allowNull: true
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        path_ids: {
            type: DataTypes.STRING(255),
            allowNull: true
        }
    }, {
        tableName: 'category',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    Category.associate = models => {
        Category.belongsTo(models.Category, {
            foreignKey: 'parent_category_id',
            as: 'parentCategory'
        });
        Category.hasMany(models.Category, {
            foreignKey: 'parent_category_id',
            as: 'subCategories'
        });
        Category.hasMany(models.CandidateCategoryMap, {
            foreignKey: 'category_id',
            as: 'candidateMaps'
        });
        Category.hasMany(models.AssessmentCategoryMap, {
            foreignKey: 'category_id',
            as: 'assessmentMaps'
        });
        Category.hasMany(models.AssessmentTemplateCategoryMap, {
            foreignKey: 'category_id',
            as: 'templateMaps'
        });
        Category.hasMany(models.QuestionCategoryMap, {
            foreignKey: 'category_id',
            as: 'questionMaps'
        });
        Category.hasMany(models.QuestionPolicyRule, {
            foreignKey: 'category_id',
            as: 'policyRules'
        });
    };

    return Category;
};
