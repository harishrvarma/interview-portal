'use strict';

module.exports = (sequelize, DataTypes) => {
    const District = sequelize.define('District', {
        district_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        district_name: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true
        }
    }, {
        tableName: 'district',
        underscored: true,
        timestamps: false
    });

    District.associate = models => {
        District.hasMany(models.College, {
            foreignKey: 'district_id',
            as: 'colleges'
        });
    };

    return District;
};
