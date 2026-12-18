'use strict';

module.exports = (sequelize, DataTypes) => {
    const CollegeCourseBranchMap = sequelize.define('CollegeCourseBranchMap', {
        branch_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        college_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        course_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        branch_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        }
    }, {
        tableName: 'college_course_branch_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    CollegeCourseBranchMap.associate = models => {
        CollegeCourseBranchMap.belongsTo(models.College, {
            foreignKey: 'college_id',
            as: 'college'
        });
        CollegeCourseBranchMap.belongsTo(models.CollegeCourse, {
            foreignKey: 'course_id',
            as: 'course'
        });
        CollegeCourseBranchMap.belongsTo(models.CollegeCourseBranch, {
            foreignKey: 'branch_id',
            as: 'branch'
        });
    };

    return CollegeCourseBranchMap;
};
