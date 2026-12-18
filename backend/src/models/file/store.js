'use strict';

module.exports = (sequelize, DataTypes) => {
    const FileStore = sequelize.define('FileStore', {
        file_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        file_name: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        file_path: {
            type: DataTypes.TEXT,
            allowNull: false
        },
        mime_type: {
            type: DataTypes.STRING(100),
            allowNull: true
        },
        file_size_bytes: {
            type: DataTypes.BIGINT,
            allowNull: true
        }
    }, {
        tableName: 'file_store',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'update_at'
    });

    FileStore.associate = models => {
        FileStore.hasMany(models.Candidate, {
            foreignKey: 'resume_file_id',
            as: 'resumeCandidates'
        });
        FileStore.hasMany(models.Candidate, {
            foreignKey: 'profile_photo_file_id',
            as: 'photoCandidates'
        });
        FileStore.hasMany(models.AssessmentCandidatePaperCapture, {
            foreignKey: 'file_id',
            as: 'captures'
        });
    };

    return FileStore;
};
