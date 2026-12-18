'use strict';

module.exports = (sequelize, DataTypes) => {
    const TableField = sequelize.define('TableField', {
        field_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
        },
        ref_code: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
        },
        table_name: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        field_name: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        field_label: {
            type: DataTypes.STRING(150),
            allowNull: false,
        },
        data_type: {
            type: DataTypes.STRING(30),
            allowNull: false,
        },
        is_configurable: {
            type: DataTypes.TINYINT(1),
            defaultValue: 1,
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            defaultValue: 1,
        },
    }, {
        tableName: 'table_field',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at',
    });

    TableField.associate = models => {
        TableField.hasMany(models.TableFieldOption, {
            foreignKey: 'field_id',
            as: 'options',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE',
        });
    };

    return TableField;
};
