'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionOption = sequelize.define('QuestionOption', {
        option_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        question_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        option_key: {
            type: DataTypes.STRING(10),
            allowNull: true
        },
        option_text: {
            type: DataTypes.TEXT('long'),
            allowNull: true
        },
        is_correct: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        },
        correct_position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        }
    }, {
        tableName: 'question_option',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionOption.associate = models => {
        QuestionOption.belongsTo(models.Question, {
            foreignKey: 'question_id',
            as: 'question'
        });
        QuestionOption.hasOne(models.QuestionOptionMedia, {
            foreignKey: 'question_option_id',
            as: 'media'
        });
    };

    return QuestionOption;
};
