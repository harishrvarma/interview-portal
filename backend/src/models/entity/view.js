'use strict';

module.exports = (sequelize, DataTypes) => {
    const EntityView = sequelize.define('EntityView', {
        view_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        entity_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        view_code: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        label: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        render_mode: {
            type: DataTypes.ENUM('page', 'modal'),
            defaultValue: 'page',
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
        tableName: 'entity_view',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    EntityView.associate = models => {
        EntityView.belongsTo(models.Entity, {
            foreignKey: 'entity_id',
            as: 'entity',
        });
        EntityView.hasMany(models.EntityViewTab, {
            foreignKey: 'view_id',
            as: 'tabs',
        });
    };

    return EntityView;
};
