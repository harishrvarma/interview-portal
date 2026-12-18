'use strict';

module.exports = (sequelize, DataTypes) => {
    const College = sequelize.define('College', {
        college_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(150),
            allowNull: false
        },
        college_type_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        university_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        district_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        tuition_fee_details: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        has_boys_hostel: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        has_girls_hostel: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        has_mess: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        has_transportation: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        remarks: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        }
    }, {
        tableName: 'college',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    College.associate = models => {
        College.hasMany(models.CandidateCampus, {
            foreignKey: 'college_id',
            as: 'candidates'
        });
        College.hasMany(models.AssessmentCollegeMap, {
            foreignKey: 'college_id',
            as: 'assessmentMaps'
        });
        College.hasMany(models.CollegeCourseBranchMap, {
            foreignKey: 'college_id',
            as: 'courseBranchMaps'
        });
        College.belongsTo(models.University, {
            foreignKey: 'university_id',
            as: 'university'
        });
        College.belongsTo(models.District, {
            foreignKey: 'district_id',
            as: 'district'
        });
        College.belongsTo(models.CollegeType, {
            foreignKey: 'college_type_id',
            as: 'collegeType'
        });
        College.hasMany(models.CollegeBranchSeat, {
            foreignKey: 'college_id',
            as: 'branchSeats'
        });
    };

    return College;
};
