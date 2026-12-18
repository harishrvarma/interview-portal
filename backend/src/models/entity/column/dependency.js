'use strict';

module.exports = (sequelize, DataTypes) => {
    const EntityColumnDependency = sequelize.define('EntityColumnDependency', {
        dependency_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        column_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        dependent_column_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        optional: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0,
        },
    }, {
        tableName: 'entity_column_dependency',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    });

    EntityColumnDependency.associate = models => {
        EntityColumnDependency.belongsTo(models.EntityColumn, {
            foreignKey: 'column_id',
            as: 'column',
        });
        EntityColumnDependency.belongsTo(models.EntityColumn, {
            foreignKey: 'dependent_column_id',
            as: 'dependentColumn',
        });
    };

    return EntityColumnDependency;
};
