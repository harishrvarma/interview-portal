'use strict';

module.exports = (sequelize, DataTypes) => {
    const ConfigField = sequelize.define('ConfigField', {
        config_field_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        config_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false
        },
        config_key: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        label: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        value: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        default_value: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true
        },
        input_type: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        is_required: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        },
        position: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00
        }
    }, {
        tableName: 'config_field',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    ConfigField.associate = models => {
        ConfigField.belongsTo(models.Config, {
            foreignKey: 'config_id',
            as: 'config'
        });
        ConfigField.hasMany(models.ConfigFieldOption, {
            foreignKey: 'config_field_id',
            as: 'options'
        });
    };

    return ConfigField;
};
