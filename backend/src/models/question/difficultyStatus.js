'use strict';

module.exports = (sequelize, DataTypes) => {
    const DifficultyStatus = sequelize.define('DifficultyStatus', {
        difficulty_status_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        display_label: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        position: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        bgcolor: {
            type: DataTypes.STRING(30),
            allowNull: true
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        default_marks: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1
        },
        default_time: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            defaultValue: 60.00
        }
    }, {
        tableName: 'difficulty_status',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    DifficultyStatus.associate = models => {
        DifficultyStatus.hasMany(models.Question, {
            foreignKey: 'difficulty_status_id',
            as: 'questions'
        });
        DifficultyStatus.hasMany(models.QuestionPaper, {
            foreignKey: 'difficulty_status_id',
            as: 'papers'
        });
        DifficultyStatus.hasMany(models.QuestionPolicyRule, {
            foreignKey: 'difficulty_status_id',
            as: 'policyRules'
        });
    };

    return DifficultyStatus;
};
