'use strict';

module.exports = (sequelize, DataTypes) => {
    const AdminRole = sequelize.define('AdminRole', {
        role_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
    }, {
        tableName: 'admin_role',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    AdminRole.associate = models => {
        AdminRole.hasMany(models.Admin, {
            foreignKey: 'role_id',
            as: 'admins',
        });
    };

    return AdminRole;
};
