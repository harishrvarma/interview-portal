'use strict';

module.exports = (sequelize, DataTypes) => {
    const TableFieldOption = sequelize.define('TableFieldOption', {
        field_option_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
        },
        field_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        option_label: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        option_value: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true,
            defaultValue: null,
        },
        is_default: {
            type: DataTypes.TINYINT(1),
            defaultValue: 0,
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            defaultValue: 1,
        },
        metadata_json: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: null,
        },
    }, {
        tableName: 'table_field_option',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at',
    });

    TableFieldOption.associate = models => {
        TableFieldOption.belongsTo(models.TableField, {
            foreignKey: 'field_id',
            as: 'field',
        });
    };

    return TableFieldOption;
};
