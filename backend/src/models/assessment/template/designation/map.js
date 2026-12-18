'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentTemplateDesignationMap = sequelize.define('AssessmentTemplateDesignationMap', {
        designation_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        template_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        designation_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'assessment_template_designation_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });

    AssessmentTemplateDesignationMap.associate = models => {
        AssessmentTemplateDesignationMap.belongsTo(models.AssessmentTemplate, {
            foreignKey: 'template_id',
            as: 'template'
        });
        AssessmentTemplateDesignationMap.belongsTo(models.Designation, {
            foreignKey: 'designation_id',
            as: 'designation'
        });
    };

    return AssessmentTemplateDesignationMap;
};
