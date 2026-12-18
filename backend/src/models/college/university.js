'use strict';

module.exports = (sequelize, DataTypes) => {
    const University = sequelize.define('University', {
        university_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        university_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true
        }
    }, {
        tableName: 'university',
        underscored: true,
        timestamps: false
    });

    University.associate = models => {
        University.hasMany(models.College, {
            foreignKey: 'university_id',
            as: 'colleges'
        });
    };

    return University;
};
