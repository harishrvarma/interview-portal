'use strict';

module.exports = (sequelize, DataTypes) => {
    const CollegeCourse = sequelize.define('CollegeCourse', {
        course_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        course_code: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true
        },
        display_label: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        is_postgraduate: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        }
    }, {
        tableName: 'college_course',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    CollegeCourse.associate = models => {
        CollegeCourse.hasMany(models.CollegeCourseBranchMap, {
            foreignKey: 'course_id',
            as: 'branchMaps'
        });
        CollegeCourse.hasMany(models.CandidateCampus, {
            foreignKey: 'course_id',
            as: 'campusProfiles'
        });
        CollegeCourse.hasMany(models.AssessmentCourseMap, {
            foreignKey: 'course_id',
            as: 'assessmentMaps'
        });
    };

    return CollegeCourse;
};
