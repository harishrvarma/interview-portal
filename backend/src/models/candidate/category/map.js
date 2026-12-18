'use strict';

module.exports = (sequelize, DataTypes) => {
    const CandidateCategoryMap = sequelize.define('CandidateCategoryMap', {
        category_map_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        candidate_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        category_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        is_primary: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        },
        assigned_at: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: DataTypes.NOW
        }
    }, {
        tableName: 'candidate_category_map',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    CandidateCategoryMap.associate = models => {
        CandidateCategoryMap.belongsTo(models.Candidate, {
            foreignKey: 'candidate_id',
            as: 'candidate'
        });
        CandidateCategoryMap.belongsTo(models.Category, {
            foreignKey: 'category_id',
            as: 'category'
        });
    };

    return CandidateCategoryMap;
};
