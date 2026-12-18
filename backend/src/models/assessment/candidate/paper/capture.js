'use strict';

module.exports = (sequelize, DataTypes) => {
    const AssessmentCandidatePaperCapture = sequelize.define('AssessmentCandidatePaperCapture', {
        capture_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        candidate_paper_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        file_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        }
    }, {
        tableName: 'assessment_candidate_paper_capture',
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    AssessmentCandidatePaperCapture.associate = models => {
        AssessmentCandidatePaperCapture.belongsTo(models.AssessmentCandidatePaper, {
            foreignKey: 'candidate_paper_id',
            as: 'candidatePaper'
        });
        AssessmentCandidatePaperCapture.belongsTo(models.FileStore, {
            foreignKey: 'file_id',
            as: 'fileStore'
        });
    };

    return AssessmentCandidatePaperCapture;
};
