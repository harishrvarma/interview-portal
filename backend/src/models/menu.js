'use strict';

module.exports = (sequelize, DataTypes) => {
    const Menu = sequelize.define('Menu', {
        menu_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        parent_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        title: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        menu_type: {
            type: DataTypes.ENUM('FOLDER', 'LINK'),
            allowNull: false,
            defaultValue: 'LINK'
        },
        route_path: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        icon_class: {
            type: DataTypes.STRING(100),
            allowNull: true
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
        },
        path_ids: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        level_depth: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 0
        }
    }, {
        tableName: 'menu',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    Menu.associate = models => {
        Menu.belongsTo(models.Menu, {
            foreignKey: 'parent_id',
            as: 'parent'
        });
        Menu.hasMany(models.Menu, {
            foreignKey: 'parent_id',
            as: 'subMenus'
        });
    };

    return Menu;
};
