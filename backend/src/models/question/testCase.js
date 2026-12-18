'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionTestCase = sequelize.define('QuestionTestCase', {
        test_case_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        question_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        input_data: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        expected_output: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        is_hidden: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true,
            defaultValue: 1.00
        }
    }, {
        tableName: 'question_test_cases',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    QuestionTestCase.associate = models => {
        QuestionTestCase.belongsTo(models.Question, {
            foreignKey: 'question_id',
            as: 'question'
        });
    };

    return QuestionTestCase;
};
