'use strict';

module.exports = (sequelize, DataTypes) => {
    const CollegeType = sequelize.define('CollegeType', {
        college_type_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        type_name: {
            type: DataTypes.STRING(150),
            allowNull: false,
            unique: true
        }
    }, {
        tableName: 'college_type',
        underscored: true,
        timestamps: false
    });

    CollegeType.associate = models => {
        CollegeType.hasMany(models.College, {
            foreignKey: 'college_type_id',
            as: 'colleges'
        });
    };

    return CollegeType;
};
