'use strict';

module.exports = (sequelize, DataTypes) => {
    const Entity = sequelize.define('Entity', {
        entity_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        entity_code: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true,
        },
        entity_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        default_sort_field: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        default_sort_direction: {
            type: DataTypes.ENUM('ASC', 'DESC'),
            allowNull: true,
            defaultValue: 'DESC',
        },
        status: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1,
        },
    }, {
        tableName: 'entity',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    Entity.associate = models => {
        Entity.hasMany(models.EntityColumn, {
            foreignKey: 'entity_id',
            as: 'columns',
        });
        Entity.hasMany(models.ColumnGroup, {
            foreignKey: 'entity_id',
            as: 'groups',
        });
    };

    return Entity;
};
