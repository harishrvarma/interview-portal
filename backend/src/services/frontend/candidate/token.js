'use strict';

const jwt = require('jsonwebtoken');
const { CandidateToken } = require('../../../models');
const sequelize = require('sequelize');
const { AppError } = require('../../../utils/errors');

class CandidateTokenService {
    generateAccessToken(candidate) {
        return jwt.sign(
            {
                candidate_id: candidate.candidate_id,
                email: candidate.email,
                draft_token: candidate.draft_token,
                type: 'access'
            },
            process.env.JWT_SECRET || 'access-secret',
            { expiresIn: '24h' }
        );
    }

    generateRefreshToken(candidate) {
        return jwt.sign(
            {
                candidate_id: candidate.candidate_id,
                email: candidate.email,
                type: 'refresh'
            },
            process.env.JWT_REFRESH_SECRET || 'refresh-secret',
            { expiresIn: '7d' }
        );
    }

    verifyAccessToken(token) {
        try {
            return jwt.verify(token, process.env.JWT_SECRET || 'access-secret');
        } catch (error) {
            throw new AppError('Access token is invalid or expired.', 401);
        }
    }

    async saveTokens(candidateId, accessToken, refreshToken) {
        // Delete any existing tokens for this candidate
        await CandidateToken.destroy({
            where: { candidate_id: candidateId }
        });

        const now = new Date();
        const accessTokenExpiry = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24h
        const refreshTokenExpiry = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7d

        return await CandidateToken.create({
            candidate_id: candidateId,
            access_token: accessToken,
            refresh_token: refreshToken,
            expires_at: accessTokenExpiry,
            refresh_expires_at: refreshTokenExpiry,
            is_active: true
        });
    }

    async getAccessToken(token, candidateId) {
        const tokenRecord = await CandidateToken.findOne({
            where: {
                candidate_id: candidateId,
                access_token: token,
                is_active: true
            }
        });
        if (tokenRecord && new Date(tokenRecord.expires_at) >= new Date()) {
            return tokenRecord;
        }
        return null;
    }

    async invalidateToken(token, candidateId) {
        await CandidateToken.destroy({
            where: {
                candidate_id: candidateId,
                access_token: token
            }
        });
    }

    async invalidateAllTokens(candidateId) {
        await CandidateToken.destroy({
            where: { candidate_id: candidateId }
        });
    }
}

module.exports = new CandidateTokenService();
