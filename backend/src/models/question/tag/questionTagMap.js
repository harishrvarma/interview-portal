'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionTagMap = sequelize.define('QuestionTagMap', {
        tag_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        question_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        tag_id: {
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
        tableName: 'question_tag_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionTagMap.associate = models => {
        QuestionTagMap.belongsTo(models.Question, {
            foreignKey: 'question_id',
            as: 'question'
        });
        QuestionTagMap.belongsTo(models.Tag, {
            foreignKey: 'tag_id',
            as: 'tag'
        });
    };

    return QuestionTagMap;
};
