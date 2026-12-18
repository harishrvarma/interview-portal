'use strict';

module.exports = (sequelize, DataTypes) => {
    const Department = sequelize.define('Department', {
        department_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        }
    }, {
        tableName: 'department',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    Department.associate = models => {
        Department.hasMany(models.CandidateInternal, {
            foreignKey: 'department_id',
            as: 'internalCandidates'
        });
    };

    return Department;
};
