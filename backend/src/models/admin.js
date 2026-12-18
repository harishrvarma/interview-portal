'use strict';

module.exports = (sequelize, DataTypes) => {
    const Admin = sequelize.define('Admin', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        first_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        last_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true
        },
        password: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        status: {
            type: DataTypes.TINYINT,
            allowNull: false,
            defaultValue: 1
        },
        role_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null
        },
        last_login_date: {
            type: DataTypes.DATE,
            allowNull: true
        }
    }, {
        tableName: 'admin',
        underscored: true,
        timestamps: true,
        paranoid: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        deletedAt: 'deleted_at'
    });

    Admin.associate = models => {
        Admin.belongsTo(models.AdminRole, {
            foreignKey: 'role_id',
            as: 'role'
        });

        Admin.hasMany(models.AdminToken, {
            foreignKey: 'admin_id',
            as: 'tokens'
        });
    };

    return Admin;
};
