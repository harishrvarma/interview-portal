'use strict';

module.exports = (sequelize, DataTypes) => {
    const CandidateToken = sequelize.define('CandidateToken', {
        token_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        candidate_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        access_token: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        refresh_token: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        expires_at: {
            type: DataTypes.DATE,
            allowNull: false
        },
        refresh_expires_at: {
            type: DataTypes.DATE,
            allowNull: false
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true
        }
    }, {
        tableName: 'candidate_token',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    CandidateToken.associate = models => {
        CandidateToken.belongsTo(models.Candidate, {
            foreignKey: 'candidate_id',
            as: 'candidate'
        });
    };

    return CandidateToken;
};
