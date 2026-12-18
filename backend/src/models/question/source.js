'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionSource = sequelize.define('QuestionSource', {
        source_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        url: {
            type: DataTypes.STRING(500),
            allowNull: true,
            defaultValue: null
        },
        primary_key: {
            type: DataTypes.STRING(255),
            allowNull: true,
            defaultValue: null
        },
        note: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    }, {
        tableName: 'question_source',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionSource.associate = models => {
        QuestionSource.hasMany(models.Question, {
            foreignKey: 'source_id',
            as: 'questions'
        });
    };

    return QuestionSource;
};
