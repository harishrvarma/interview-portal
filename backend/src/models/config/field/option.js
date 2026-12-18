'use strict';

module.exports = (sequelize, DataTypes) => {
    const ConfigFieldOption = sequelize.define('ConfigFieldOption', {
        config_field_option_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        config_field_id: {
            type: DataTypes.BIGINT.UNSIGNED,
            allowNull: false
        },
        label: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        value: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        position: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00
        }
    }, {
        tableName: 'config_field_option',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    ConfigFieldOption.associate = models => {
        ConfigFieldOption.belongsTo(models.ConfigField, {
            foreignKey: 'config_field_id',
            as: 'field'
        });
    };

    return ConfigFieldOption;
};
