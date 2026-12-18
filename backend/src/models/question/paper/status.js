'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionPaperStatus = sequelize.define('QuestionPaperStatus', {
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
        },
        is_editable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        },
        is_selectable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        },
        is_deletable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        }
    }, {
        tableName: 'question_paper_status',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    QuestionPaperStatus.associate = models => {
        QuestionPaperStatus.hasMany(models.QuestionPaper, {
            foreignKey: 'status_id',
            as: 'papers'
        });
    };

    return QuestionPaperStatus;
};
