'use strict';

module.exports = (sequelize, DataTypes) => {
    const AdminResource = sequelize.define('AdminResource', {
        resource_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        parent_resource_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        method: {
            type: DataTypes.STRING(10),
            allowNull: true
        },
        route: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        path_ids: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        level_depth: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: false,
            defaultValue: 0.00
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1
        }
    }, {
        tableName: 'admin_resource',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AdminResource.associate = models => {
        AdminResource.belongsTo(models.AdminResource, {
            foreignKey: 'parent_resource_id',
            as: 'parent'
        });
        AdminResource.hasMany(models.AdminResource, {
            foreignKey: 'parent_resource_id',
            as: 'subResources'
        });
    };

    return AdminResource;
};
