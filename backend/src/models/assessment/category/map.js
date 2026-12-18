'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCategoryMap = sequelize.define('AssessmentCategoryMap', {
        category_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        category_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'assessment_category_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    AssessmentCategoryMap.associate = models => {
        AssessmentCategoryMap.belongsTo(models.Assessment, {
            foreignKey: 'assessment_id',
            as: 'assessment'
        });
        AssessmentCategoryMap.belongsTo(models.Category, {
            foreignKey: 'category_id',
            as: 'category'
        });
    };

    return AssessmentCategoryMap;
};
