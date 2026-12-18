'use strict';

module.exports = (sequelize, DataTypes) => {
    const QuestionPaperDesignationMap = sequelize.define('QuestionPaperDesignationMap', {
        paper_designation_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        designation_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'question_paper_designation_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    QuestionPaperDesignationMap.associate = models => {
        QuestionPaperDesignationMap.belongsTo(models.QuestionPaper, {
            foreignKey: 'paper_id',
            as: 'paper'
        });
        QuestionPaperDesignationMap.belongsTo(models.Designation, {
            foreignKey: 'designation_id',
            as: 'designation'
        });
    };

    return QuestionPaperDesignationMap;
};
