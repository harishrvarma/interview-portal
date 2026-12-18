'use strict';

module.exports = (sequelize, DataTypes) => {
    const EntityMassactionField = sequelize.define('EntityMassactionField', {
        field_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        massaction_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        parent_field_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null,
        },
        parent_option_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null,
        },
        field_name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        label: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        field_type: {
            type: DataTypes.ENUM('text', 'select', 'multiselect'),
            allowNull: false,
        },
        placeholder: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        is_required: {
            type: DataTypes.TINYINT(1),
            defaultValue: 0,
        },
        source_type: {
            type: DataTypes.ENUM('static', 'api'),
            allowNull: true,
        },
        option_api: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        position: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0.00,
        },
    }, {
        tableName: 'entity_massaction_field',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    EntityMassactionField.associate = models => {
        EntityMassactionField.belongsTo(models.EntityMassaction, {
            foreignKey: 'massaction_id',
            as: 'massaction',
        });
        EntityMassactionField.hasMany(models.EntityMassactionFieldOption, {
            foreignKey: 'field_id',
            as: 'options',
        });
        EntityMassactionField.belongsTo(models.EntityMassactionField, {
            foreignKey: 'parent_field_id',
            as: 'parentField',
        });
    };

    return EntityMassactionField;
};
