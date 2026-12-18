'use strict';

module.exports = (sequelize, DataTypes) => {
    const EntityMassactionFieldOption = sequelize.define('EntityMassactionFieldOption', {
        option_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        field_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        option_label: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        option_value: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        position: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00,
        },
    }, {
        tableName: 'entity_massaction_field_option',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    EntityMassactionFieldOption.associate = models => {
        EntityMassactionFieldOption.belongsTo(models.EntityMassactionField, {
            foreignKey: 'field_id',
            as: 'field',
        });
    };

    return EntityMassactionFieldOption;
};
