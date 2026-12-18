'use strict';

module.exports = (sequelize, DataTypes) => {
    const CandidateInternal = sequelize.define('CandidateInternal', {
        candidate_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            allowNull: false
        },
        employee_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        department_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        designation_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        manager_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        joining_at: {
            type: DataTypes.DATE,
            allowNull: false
        },
        employment_type: {
            type: DataTypes.STRING(30),
            allowNull: false
        }
    }, {
        tableName: 'candidate_internal',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    CandidateInternal.associate = models => {
        CandidateInternal.belongsTo(models.Candidate, {
            foreignKey: 'candidate_id',
            as: 'candidate'
        });
        CandidateInternal.belongsTo(models.Department, {
            foreignKey: 'department_id',
            as: 'department'
        });
        CandidateInternal.belongsTo(models.Designation, {
            foreignKey: 'designation_id',
            as: 'designation'
        });
        CandidateInternal.belongsTo(models.Candidate, {
            foreignKey: 'manager_id',
            as: 'manager'
        });
    };

    return CandidateInternal;
};
