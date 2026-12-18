'use strict';

module.exports = (sequelize, DataTypes) => {
    const Designation = sequelize.define('Designation', {
        designation_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        is_technical: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        }
    }, {
        tableName: 'designation',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    Designation.associate = models => {
        Designation.hasMany(models.CandidateInternal, {
            foreignKey: 'designation_id',
            as: 'internalCandidates'
        });
        Designation.hasMany(models.CandidateCampus, {
            foreignKey: 'interested_designation_id',
            as: 'interestedCampusCandidates'
        });
        Designation.hasMany(models.AssessmentDesignationMap, {
            foreignKey: 'designation_id',
            as: 'assessmentMaps'
        });
        Designation.hasMany(models.AssessmentTemplateDesignationMap, {
            foreignKey: 'designation_id',
            as: 'templateMaps'
        });
    };

    return Designation;
};
