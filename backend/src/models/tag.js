'use strict';

module.exports = (sequelize, DataTypes) => {
    const Tag = sequelize.define('Tag', {
        tag_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        position: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        }
    }, {
        tableName: 'tag',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    Tag.associate = models => {
        Tag.hasMany(models.QuestionTagMap, {
            foreignKey: 'tag_id',
            as: 'questionTagMaps'
        });
    };

    return Tag;
};
