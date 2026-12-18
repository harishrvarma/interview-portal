'use strict';

module.exports = (sequelize, DataTypes) => {
    const Config = sequelize.define('Config', {
        config_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        parent_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: true
        },
        config_key: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true
        },
        label: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        value: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        config_type: {
            type: DataTypes.ENUM('FOLDER', 'LINK', 'SECTION'),
            allowNull: false,
            defaultValue: 'FOLDER'
        },
        icon: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        position: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00
        }
    }, {
        tableName: 'config',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    Config.associate = models => {
        Config.belongsTo(models.Config, {
            foreignKey: 'parent_id',
            as: 'parent'
        });
        Config.hasMany(models.Config, {
            foreignKey: 'parent_id',
            as: 'children'
        });
        Config.hasMany(models.ConfigField, {
            foreignKey: 'config_id',
            as: 'fields'
        });
    };

    return Config;
};
