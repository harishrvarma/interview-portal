'use strict';

const jwt = require('jsonwebtoken');
const candidateService = require('../services/frontend/candidate');
const candidateTokenService = require('../services/frontend/candidate/token');
const { AppError } = require('../utils/errors');

const candidateAuthMiddleware = async (req, res, next) => {
    try {
        let token = req.cookies?.candidate_draft_token;
        
        if (!token) {
            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                token = authHeader.split(' ')[1];
            }
        }
        
        if (!token) {
            return next(new AppError('Unauthorized. Please log in.', 401));
        }
        
        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET || 'access-secret');
        } catch (err) {
            res.clearCookie('candidate_draft_token', {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax'
            });
            return next(new AppError('Session expired. Please log in again.', 401));
        }
        
        if (!decoded || !decoded.candidate_id) {
            return next(new AppError('Unauthorized. Invalid token.', 401));
        }

        // Verify stateful token in database
        const tokenRecord = await candidateTokenService.getAccessToken(token, decoded.candidate_id);
        if (!tokenRecord) {
            res.clearCookie('candidate_draft_token', {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax'
            });
            return next(new AppError('Session invalid or revoked. Please log in again.', 401));
        }
        
        const candidate = await candidateService.findByPk(decoded.candidate_id);
        if (!candidate) {
            return next(new AppError('Candidate not found.', 404));
        }
        
        if (candidate.status === 0) {
            return next(new AppError('Your account is inactive. Please contact administration.', 403));
        }
        
        req.candidate = candidate;
        req.candidateToken = token;
        next();
    } catch (error) {
        next(error);
    }
};

module.exports = candidateAuthMiddleware;

