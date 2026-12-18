'use strict';

module.exports = (sequelize, DataTypes) => {
    const EntityColumn = sequelize.define('EntityColumn', {
        column_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        entity_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            unique: 'uq_entity_column_entity_code',
        },
        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        code: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: 'uq_entity_column_entity_code',
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        group_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        filter_component: {
            type: DataTypes.STRING(50),
            allowNull: true,
        },
        position: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0,
        },
        is_default_checked: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1,
        },
        is_enabled: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1,
        },
        is_static: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1,
        },
        alignment: {
            type: DataTypes.ENUM('Left', 'Right', 'Center'),
            allowNull: false,
            defaultValue: 'Left',
        },
        ref_code: {
            type: DataTypes.STRING(255),
            allowNull: true,
            defaultValue: null,
        },
        column_width: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: null,
        },
        is_sortable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1,
        },
        is_filtrable: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 1,
        },
    }, {
        tableName: 'entity_column',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    EntityColumn.associate = models => {
        EntityColumn.belongsTo(models.Entity, {
            foreignKey: 'entity_id',
            as: 'entity',
        });
        EntityColumn.belongsTo(models.ColumnGroup, {
            foreignKey: 'group_id',
            as: 'group',
        });
        EntityColumn.hasMany(models.EntityColumnDependency, {
            foreignKey: 'column_id',
            as: 'dependencies',
        });
        EntityColumn.hasMany(models.EntityColumnDependency, {
            foreignKey: 'dependent_column_id',
            as: 'dependents',
        });
    };

    return EntityColumn;
};
