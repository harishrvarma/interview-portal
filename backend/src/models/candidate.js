'use strict';

module.exports = (sequelize, DataTypes) => {
    const Candidate = sequelize.define('Candidate', {
        candidate_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        candidate_type_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        first_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        middle_name: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        surname: {
            type: DataTypes.STRING(100),
            allowNull: false
        },
        email: {
            type: DataTypes.STRING(150),
            allowNull: false,
            unique: true
        },
        mobile_number: {
            type: DataTypes.STRING(10),
            allowNull: false
        },
        alternate_mobile_number: {
            type: DataTypes.STRING(10),
            allowNull: true
        },
        gender: {
            type: DataTypes.STRING(20),
            allowNull: true
        },
        dob: {
            type: DataTypes.DATEONLY,
            allowNull: true
        },
        linkedin_url: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        github_url: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        portfolio_url: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        resume_file_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        profile_photo_file_id: {
            type: DataTypes.INTEGER,
            allowNull: true
        },
        status: {
            type: DataTypes.TINYINT(1),
            allowNull: true,
            defaultValue: 0
        },
        registration_source: {
            type: DataTypes.STRING(30),
            allowNull: true
        },
        password: {
            type: DataTypes.STRING(255),
            allowNull: true
        },

        draft_token: {
            type: DataTypes.STRING(255),
            allowNull: true
        },
        last_access_at: {
            type: DataTypes.DATE,
            allowNull: true
        },
        allowed_access_minute: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 30
        },
        candidate_status_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 1
        },
        is_archived: {
            type: DataTypes.TINYINT(1),
            allowNull: false,
            defaultValue: 0
        }
    }, {
        tableName: 'candidate',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    Candidate.associate = models => {
        Candidate.belongsTo(models.CandidateType, {
            foreignKey: 'candidate_type_id',
            as: 'candidateType'
        });
        Candidate.belongsTo(models.CandidateStatus, {
            foreignKey: 'candidate_status_id',
            as: 'candidateStatus'
        });
        Candidate.belongsTo(models.FileStore, {
            foreignKey: 'resume_file_id',
            as: 'resume'
        });
        Candidate.belongsTo(models.FileStore, {
            foreignKey: 'profile_photo_file_id',
            as: 'profilePhoto'
        });
        Candidate.hasOne(models.CandidateCampus, {
            foreignKey: 'candidate_id',
            as: 'campusProfile'
        });
        Candidate.hasOne(models.CandidateExternal, {
            foreignKey: 'candidate_id',
            as: 'externalProfile'
        });
        Candidate.hasOne(models.CandidateInternal, {
            foreignKey: 'candidate_id',
            as: 'internalProfile'
        });
        Candidate.hasMany(models.CandidateCategoryMap, {
            foreignKey: 'candidate_id',
            as: 'categoryMaps'
        });
        Candidate.hasMany(models.AssessmentCandidate, {
            foreignKey: 'candidate_id',
            as: 'assessmentCandidates'
        });
        Candidate.hasMany(models.AssessmentCandidatePaper, {
            foreignKey: 'candidate_id',
            as: 'candidatePapers'
        });
    };

    return Candidate;
};
