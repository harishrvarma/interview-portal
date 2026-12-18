'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCollegeMap = sequelize.define('AssessmentCollegeMap', {
        collage_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        college_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'assessment_college_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    AssessmentCollegeMap.associate = models => {
        AssessmentCollegeMap.belongsTo(models.Assessment, {
            foreignKey: 'assessment_id',
            as: 'assessment'
        });
        AssessmentCollegeMap.belongsTo(models.College, {
            foreignKey: 'college_id',
            as: 'college'
        });
    };

    return AssessmentCollegeMap;
};
