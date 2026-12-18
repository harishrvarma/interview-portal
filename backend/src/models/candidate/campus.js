'use strict';

module.exports = (sequelize, DataTypes) => {
    const CandidateCampus = sequelize.define('CandidateCampus', {
        candidate_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            allowNull: false
        },
        college_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        course_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        branch_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        graduation_year: {
            type: DataTypes.SMALLINT,
            allowNull: true
        },
        current_semester: {
            type: DataTypes.SMALLINT,
            allowNull: true
        },
        education_board: {
            type: DataTypes.ENUM('GSEB', 'CBSE'),
            allowNull: true
        },
        ssc_percentage: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        ssc_percentage_percentile: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        hsc_percentage: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        cgpa_score: {
            type: DataTypes.DECIMAL(4, 2),
            allowNull: true
        },
        ssc_percentile: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        hsc_percentile: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        hsc_stream: {
            type: DataTypes.STRING(30),
            allowNull: true
        },
        physics_marks: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        chemistry_marks: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        maths_marks: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        diploma_percentage: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        jee_percentile: {
            type: DataTypes.DECIMAL(10, 7),
            allowNull: true
        },
        gujcet_percentile: {
            type: DataTypes.DECIMAL(10, 7),
            allowNull: true
        },
        current_backlog_count: {
            type: DataTypes.SMALLINT,
            allowNull: true,
            defaultValue: 0
        },
        interested_designation_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        }
    }, {
        tableName: 'candidate_campus',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    CandidateCampus.associate = models => {
        CandidateCampus.belongsTo(models.Candidate, {
            foreignKey: 'candidate_id',
            as: 'candidate'
        });
        CandidateCampus.belongsTo(models.College, {
            foreignKey: 'college_id',
            as: 'college'
        });
        CandidateCampus.belongsTo(models.Designation, {
            foreignKey: 'interested_designation_id',
            as: 'interestedDesignation'
        });
        CandidateCampus.belongsTo(models.CollegeCourse, {
            foreignKey: 'course_id',
            as: 'course'
        });
        CandidateCampus.belongsTo(models.CollegeCourseBranch, {
            foreignKey: 'branch_id',
            as: 'branch'
        });
    };

    return CandidateCampus;
};
