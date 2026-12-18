'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionMedia = sequelize.define('QuestionMedia', {
        media_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        question_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        media_type: {
            type: DataTypes.STRING(30),
            allowNull: false
        },
        file_title: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        file_path: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        mime_type: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        file_size_bytes: {
            type: DataTypes.BIGINT,
            allowNull: true
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        }
    }, {
        tableName: 'question_media',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionMedia.associate = models => {
        QuestionMedia.belongsTo(models.Question, {
            foreignKey: 'question_id',
            as: 'question'
        });
    };

    return QuestionMedia;
};
