'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionPolicy = sequelize.define('QuestionPolicy', {
        policy_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        total_marks: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true
        },
        duration_minutes: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        difficulty_status_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        designation_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        }
    }, {
        tableName: 'question_policy',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionPolicy.associate = models => {
        QuestionPolicy.belongsTo(models.DifficultyStatus, {
            foreignKey: 'difficulty_status_id',
            as: 'difficultyStatus'
        });
        QuestionPolicy.belongsTo(models.Designation, {
            foreignKey: 'designation_id',
            as: 'designation'
        });
        QuestionPolicy.hasMany(models.QuestionPaper, {
            foreignKey: 'policy_id',
            as: 'questionPapers'
        });
        QuestionPolicy.hasMany(models.QuestionPolicyRule, {
            foreignKey: 'policy_id',
            as: 'rules'
        });
        QuestionPolicy.hasMany(models.QuestionPolicySection, {
            foreignKey: 'policy_id',
            as: 'sections'
        });
    };

    return QuestionPolicy;
};
