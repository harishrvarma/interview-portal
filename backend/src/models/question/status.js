'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionStatus = sequelize.define('QuestionStatus', {
        status_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        status_code: {
            type: DataTypes.STRING(30),
            allowNull: false,
            unique: true
        },
        display_label: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        is_editable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        },
        is_selectable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        is_deletable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        },
        position: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        next_status_ids: {
            type: DataTypes.JSON,
            allowNull: true
        },
        bgcolor: {
            type: DataTypes.STRING(30),
            allowNull: true
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: true
        }
    }, {
        tableName: 'question_status',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    QuestionStatus.associate = models => {
        QuestionStatus.hasMany(models.Question, {
            foreignKey: 'status_id',
            as: 'questions'
        });
    };

    return QuestionStatus;
};
