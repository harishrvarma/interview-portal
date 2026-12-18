'use strict';

module.exports = (sequelize, DataTypes) => {
    const EntityViewTab = sequelize.define('EntityViewTab', {
        tab_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        view_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        tab_code: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        label: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        component_name: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        position: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00,
        },
        is_default: {
            type: DataTypes.TINYINT(1),
            defaultValue: 0,
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            defaultValue: 1,
        },
    }, {
        tableName: 'entity_view_tab',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    EntityViewTab.associate = models => {
        EntityViewTab.belongsTo(models.EntityView, {
            foreignKey: 'view_id',
            as: 'view',
        });
    };

    return EntityViewTab;
};
