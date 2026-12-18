'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionCategoryMap = sequelize.define('QuestionCategoryMap', {
        category_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        question_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        category_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        is_primary: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        }
    }, {
        tableName: 'question_category_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionCategoryMap.associate = models => {
        QuestionCategoryMap.belongsTo(models.Question, {
            foreignKey: 'question_id',
            as: 'question'
        });
        QuestionCategoryMap.belongsTo(models.Category, {
            foreignKey: 'category_id',
            as: 'category'
        });
    };

    return QuestionCategoryMap;
};
