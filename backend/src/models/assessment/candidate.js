'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidate = sequelize.define('AssessmentCandidate', {
        assessment_candidate_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        assessment_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        candidate_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        registration_number: {
            type: DataTypes.STRING(100),
            allowNull: false,
            unique: true
        },
        registration_source: {
            type: DataTypes.STRING(30),
            allowNull: false
        },
        status_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        registered_at: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: DataTypes.NOW
        },
        created_by_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'assessment_candidate',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    AssessmentCandidate.associate = models => {
        AssessmentCandidate.belongsTo(models.Assessment, {
            foreignKey: 'assessment_id',
            as: 'assessment'
        });
        AssessmentCandidate.belongsTo(models.Candidate, {
            foreignKey: 'candidate_id',
            as: 'candidate'
        });
        AssessmentCandidate.belongsTo(models.Admin, {
            foreignKey: 'created_by_id',
            as: 'creator'
        });
        AssessmentCandidate.belongsTo(models.AssessmentCandidateStatus, {
            foreignKey: 'status_id',
            as: 'status'
        });
        AssessmentCandidate.hasMany(models.AssessmentCandidatePaper, {
            foreignKey: 'assessment_candidate_id',
            as: 'candidatePapers'
        });
    };

    return AssessmentCandidate;
};

