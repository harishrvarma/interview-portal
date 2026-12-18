'use strict';

module.exports = (sequelize, DataTypes) => {
    const CandidateType = sequelize.define('CandidateType', {
        candidate_type_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        candidate_type_code: {
            type: DataTypes.STRING(30),
            allowNull: false,
            unique: true
        },
        candidate_type_name: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        description: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        is_active: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 1
        }
    }, {
        tableName: 'candidate_type',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    CandidateType.associate = models => {
        CandidateType.hasMany(models.Candidate, {
            foreignKey: 'candidate_type_id',
            as: 'candidates'
        });
    };

    return CandidateType;
};
