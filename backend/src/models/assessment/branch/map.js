'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentBranchMap = sequelize.define('AssessmentBranchMap', {
        branch_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        branch_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'assessment_branch_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    AssessmentBranchMap.associate = models => {
        AssessmentBranchMap.belongsTo(models.Assessment, {
            foreignKey: 'assessment_id',
            as: 'assessment'
        });
        AssessmentBranchMap.belongsTo(models.CollegeCourseBranch, {
            foreignKey: 'branch_id',
            as: 'branch'
        });
    };

    return AssessmentBranchMap;
};
