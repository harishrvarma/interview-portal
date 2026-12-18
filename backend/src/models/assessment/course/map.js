'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCourseMap = sequelize.define('AssessmentCourseMap', {
        course_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        course_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'assessment_course_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    AssessmentCourseMap.associate = models => {
        AssessmentCourseMap.belongsTo(models.Assessment, {
            foreignKey: 'assessment_id',
            as: 'assessment'
        });
        AssessmentCourseMap.belongsTo(models.CollegeCourse, {
            foreignKey: 'course_id',
            as: 'course'
        });
    };

    return AssessmentCourseMap;
};
