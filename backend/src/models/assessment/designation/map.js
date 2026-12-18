'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentDesignationMap = sequelize.define('AssessmentDesignationMap', {
        designation_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        designation_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'assessment_designation_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    AssessmentDesignationMap.associate = models => {
        AssessmentDesignationMap.belongsTo(models.Assessment, {
            foreignKey: 'assessment_id',
            as: 'assessment'
        });
        AssessmentDesignationMap.belongsTo(models.Designation, {
            foreignKey: 'designation_id',
            as: 'designation'
        });
    };

    return AssessmentDesignationMap;
};
