'use strict';

module.exports = (sequelize, DataTypes) => {
    const ColumnGroup = sequelize.define('ColumnGroup', {
        group_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        entity_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        group_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        group_code: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        position: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0,
        },
        border_color: {
            type: DataTypes.STRING(20),
            allowNull: true,
            defaultValue: null,
        },
        bg_color: {
            type: DataTypes.STRING(20),
            allowNull: true,
            defaultValue: null,
        },
    }, {
        tableName: 'entity_column_group',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    ColumnGroup.associate = models => {
        ColumnGroup.hasMany(models.EntityColumn, {
            foreignKey: 'group_id',
            as: 'columns',
        });
        ColumnGroup.belongsTo(models.Entity, {
            foreignKey: 'entity_id',
            as: 'entity',
        });
    };

    return ColumnGroup;
};
