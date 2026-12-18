'use strict';

const candidateService = require('../../services/frontend/candidate');
const candidateTokenService = require('../../services/frontend/candidate/token');
const Helper = require('../../helpers/data');
const { sendResponse } = require('../../helpers/response');
const { AppError } = require('../../utils/errors');
const jwt = require('jsonwebtoken');

class CandidateController {
    async login(req, res, next) {
        try {
            const { email, password } = req.body || {};
            
            if (!email || !email.trim()) {
                return next(new AppError('Email is required', 400));
            }
            if (!password || !password.trim()) {
                return next(new AppError('Password is required', 400));
            }

            const candidate = await candidateService.findByEmail(email.trim());
            if (!candidate) {
                return next(new AppError('Invalid email or password', 401));
            }

            // check status: 0 = inactive
            if (candidate.status === 0) {
                return next(new AppError('Your account is inactive. Please contact administration.', 403));
            }

            if (!candidate.password) {
                return next(new AppError('Invalid email or password', 401));
            }

            // decrypt stored password (which stores encrypted draft token) and compare
            const decryptedPassword = await Helper.decryptValue(candidate.password);
            if (password !== decryptedPassword) {
                return next(new AppError('Invalid email or password', 401));
            }

            // Generate stateful access/refresh tokens
            const accessToken = candidateTokenService.generateAccessToken(candidate);
            const refreshToken = candidateTokenService.generateRefreshToken(candidate);

            // Save tokens to DB
            await candidateTokenService.saveTokens(candidate.candidate_id, accessToken, refreshToken);

            // Set cookie candidate_draft_token
            res.cookie('candidate_draft_token', accessToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 24 * 60 * 60 * 1000 // 24 hours
            });

            return sendResponse(res, {
                success: true,
                message: 'Logged in successfully',
                data: {
                    candidate_id: candidate.candidate_id,
                    draft_token: accessToken
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async me(req, res, next) {
        try {
            const candidate = req.candidate;
            return sendResponse(res, {
                success: true,
                data: {
                    candidate_id: candidate.candidate_id,
                    email: candidate.email,
                    first_name: candidate.first_name,
                    middle_name: candidate.middle_name,
                    surname: candidate.surname,
                    mobile_number: candidate.mobile_number,
                    draft_token: candidate.draft_token,
                    status: candidate.status
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async changePassword(req, res, next) {
        try {
            const { oldPassword, newPassword } = req.body || {};
            const candidate = req.candidate;

            if (!oldPassword || !oldPassword.trim()) {
                return next(new AppError('Old password is required', 400));
            }
            if (!newPassword || !newPassword.trim()) {
                return next(new AppError('New password is required', 400));
            }

            // decrypt stored password and compare
            const decryptedPassword = await Helper.decryptValue(candidate.password);
            if (oldPassword.trim() !== decryptedPassword) {
                return next(new AppError('Invalid old password', 400));
            }

            // encrypt new password
            const encryptedPassword = await Helper.encryptValue(newPassword.trim());

            // update candidate password (note: last_access_at is not updated, status is untouched)
            await candidateService.update(candidate.candidate_id, {
                password: encryptedPassword
            });

            return sendResponse(res, {
                success: true,
                message: 'Password changed successfully'
            });
        } catch (error) {
            next(error);
        }
    }

    async getDrives(req, res, next) {
        try {
            const candidate = req.candidate;
            const drives = await candidateService.getCandidateDrives(candidate.candidate_id);
            return sendResponse(res, {
                success: true,
                message: 'Drives retrieved successfully',
                data: drives
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CandidateController();

