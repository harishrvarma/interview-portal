'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionOptionMedia = sequelize.define('QuestionOptionMedia', {
        media_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        question_option_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        media_type: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        file_title: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        file_path: {
            type: DataTypes.STRING(255),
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
            allowNull: false,
            defaultValue: 1.00
        }
    }, {
        tableName: 'question_option_media',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionOptionMedia.associate = models => {
        QuestionOptionMedia.belongsTo(models.QuestionOption, {
            foreignKey: 'question_option_id',
            as: 'option'
        });
    };

    return QuestionOptionMedia;
};
