'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionCodingMap = sequelize.define('QuestionCodingMap', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        question_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        execution_environment_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'question_coding_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    QuestionCodingMap.associate = models => {
        QuestionCodingMap.belongsTo(models.Question, {
            foreignKey: 'question_id',
            as: 'question'
        });
        QuestionCodingMap.belongsTo(models.ExecutionEnvironment, {
            foreignKey: 'execution_environment_id',
            as: 'executionEnvironment'
        });
    };

    return QuestionCodingMap;
};
