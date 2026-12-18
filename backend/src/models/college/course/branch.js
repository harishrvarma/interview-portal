'use strict';

module.exports = (sequelize, DataTypes) => {
    const CollegeCourseBranch = sequelize.define('CollegeCourseBranch', {
        branch_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        branch_code: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true
        },
        display_label: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        is_core_tech: {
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
        tableName: 'college_course_branch',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    CollegeCourseBranch.associate = models => {
        CollegeCourseBranch.hasMany(models.CollegeCourseBranchMap, {
            foreignKey: 'branch_id',
            as: 'branchMaps'
        });
        CollegeCourseBranch.hasMany(models.CandidateCampus, {
            foreignKey: 'branch_id',
            as: 'campusProfiles'
        });
        CollegeCourseBranch.hasMany(models.AssessmentBranchMap, {
            foreignKey: 'branch_id',
            as: 'assessmentMaps'
        });
        CollegeCourseBranch.hasMany(models.CollegeBranchSeat, {
            foreignKey: 'branch_id',
            as: 'branchSeats'
        });
    };

    return CollegeCourseBranch;
};
