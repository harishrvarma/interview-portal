'use strict';

module.exports = (sequelize, DataTypes) => {
    const Question = sequelize.define('Question', {
        question_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        parent_question_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        question_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        is_latest_version: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        },
        question_type_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        question_text: {
            type: DataTypes.TEXT('long'),
            allowNull: false
        },
        instruction_text: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        answer_explanation: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        difficulty_status_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 1
        },
        config_json: {
            type: DataTypes.JSON,
            allowNull: true
        },
        source_type: {
            type: DataTypes.STRING(30),
            allowNull: true
        },
        source_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null
        },
        source_primary_id: {
            type: DataTypes.STRING(255),
            allowNull: true,
            defaultValue: null
        },
        answer_text: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        status_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1
        },
        created_by_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        approved_by_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        is_archived: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        }
    }, {
        tableName: 'question',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    Question.associate = models => {
        if (models.QuestionSource) {
            Question.belongsTo(models.QuestionSource, {
                foreignKey: 'source_id',
                as: 'source'
            });
        }
        Question.belongsTo(models.Question, {
            foreignKey: 'parent_question_id',
            as: 'parentQuestion'
        });
        Question.belongsTo(models.QuestionType, {
            foreignKey: 'question_type_id',
            as: 'questionType'
        });
        Question.belongsTo(models.Admin, {
            foreignKey: 'created_by_id',
            as: 'creator'
        });
        Question.belongsTo(models.Admin, {
            foreignKey: 'approved_by_id',
            as: 'approver'
        });
        Question.belongsTo(models.QuestionStatus, {
            foreignKey: 'status_id',
            as: 'status'
        });
        Question.belongsTo(models.DifficultyStatus, {
            foreignKey: 'difficulty_status_id',
            as: 'difficultyStatus'
        });
        Question.hasMany(models.Question, {
            foreignKey: 'parent_question_id',
            as: 'versions'
        });
        Question.hasMany(models.QuestionCategoryMap, {
            foreignKey: 'question_id',
            as: 'categoryMaps'
        });
        Question.hasMany(models.QuestionTagMap, {
            foreignKey: 'question_id',
            as: 'tagMaps'
        });
        Question.hasMany(models.QuestionMedia, {
            foreignKey: 'question_id',
            as: 'media'
        });
        Question.hasMany(models.QuestionOption, {
            foreignKey: 'question_id',
            as: 'options'
        });
        Question.hasMany(models.QuestionPaperQuestion, {
            foreignKey: 'question_id',
            as: 'paperQuestions'
        });
        Question.hasMany(models.QuestionTestCase, {
            foreignKey: 'question_id',
            as: 'testCases'
        });
        Question.hasMany(models.QuestionCodingMap, {
            foreignKey: 'question_id',
            as: 'codingMaps'
        });
    };

    return Question;
};
