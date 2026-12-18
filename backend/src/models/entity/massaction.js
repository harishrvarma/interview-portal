'use strict';

module.exports = (sequelize, DataTypes) => {
    const EntityMassaction = sequelize.define('EntityMassaction', {
        massaction_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        entity_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        action_code: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        label: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        api_endpoint: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        method: {
            type: DataTypes.ENUM('POST', 'PUT', 'PATCH', 'DELETE'),
            defaultValue: 'POST',
        },
        selection_type: {
            type: DataTypes.ENUM('multiple', 'single', 'none'),
            allowNull: false,
            defaultValue: 'multiple',
        },
        on_success: {
            type: DataTypes.ENUM('refresh_grid', 'redirect', 'modal', 'none'),
            allowNull: false,
            defaultValue: 'refresh_grid',
        },
        on_success_config: {
            type: DataTypes.JSON,
            allowNull: true,
        },
        position: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00,
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            defaultValue: 1,
        },
    }, {
        tableName: 'entity_massaction',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    EntityMassaction.associate = models => {
        EntityMassaction.belongsTo(models.Entity, {
            foreignKey: 'entity_id',
            as: 'entity',
        });
        EntityMassaction.hasMany(models.EntityMassactionField, {
            foreignKey: 'massaction_id',
            as: 'fields',
        });
    };

    return EntityMassaction;
};
