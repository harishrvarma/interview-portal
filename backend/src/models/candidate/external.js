'use strict';

module.exports = (sequelize, DataTypes) => {
    const CandidateExternal = sequelize.define('CandidateExternal', {
        candidate_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            allowNull: false
        },
        total_experience: {
            type: DataTypes.DECIMAL(4, 1),
            allowNull: false
        },
        current_company: {
            type: DataTypes.STRING(150),
            allowNull: true
        },
        current_designation: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        notice_period_days: {
            type: DataTypes.SMALLINT,
            allowNull: true
        }
    }, {
        tableName: 'candidate_external',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    CandidateExternal.associate = models => {
        CandidateExternal.belongsTo(models.Candidate, {
            foreignKey: 'candidate_id',
            as: 'candidate'
        });
    };

    return CandidateExternal;
};
