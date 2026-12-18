'use strict';

const registrationService = require('../../services/frontend/candidate/registration');
const candidateService = require('../../services/frontend/candidate');
const { sendResponse } = require('../../helpers/response');
const { AppError } = require('../../utils/errors');

class RegistrationController {
    async checkAssessment(req, res, next) {
        try {
            const { url_key } = req.params;
            if (!url_key) {
                return next(new AppError('URL key is required', 400));
            }
            
            const assessment = await registrationService.getAssessmentByUrlKey(url_key);
            
            if (!assessment) {
                return next(new AppError('Assessment not found', 404));
            }

            const now = new Date();
            const startAt = assessment.registration_start_at ? new Date(assessment.registration_start_at) : null;
            const endAt = assessment.registration_end_at ? new Date(assessment.registration_end_at) : null;

            const collegeName = assessment.collegeMaps?.[0]?.college?.name || '';

            if (startAt && now < startAt) {
                return sendResponse(res, {
                    success: true,
                    message: 'Assessment registration is not open yet',
                    data: {
                        status: 'FUTURE',
                        start_at: assessment.registration_start_at,
                        title: assessment.title,
                        description: assessment.description,
                        college_name: collegeName
                    }
                });
            }

            if (endAt && now > endAt) {
                return sendResponse(res, {
                    success: true,
                    message: 'Assessment registration has closed',
                    data: {
                        status: 'CLOSED',
                        end_at: assessment.registration_end_at,
                        title: assessment.title,
                        description: assessment.description,
                        college_name: collegeName
                    }
                });
            }

            if (assessment.status?.status_code !== 'PUBLISHED') {
                return sendResponse(res, {
                    success: true,
                    message: 'This drive is confirmed, but the session has not been launched by the administration team yet.',
                    data: {
                        status: 'UNPUBLISHED',
                        title: assessment.title,
                        description: assessment.description,
                        college_name: collegeName
                    }
                });
            }

            return sendResponse(res, {
                success: true,
                message: 'Assessment registration is open',
                data: {
                    status: 'ACTIVE',
                    assessment_id: assessment.assessment_id,
                    title: assessment.title,
                    description: assessment.description,
                    registration_start_at: assessment.registration_start_at,
                    registration_end_at: assessment.registration_end_at,
                    college_name: collegeName
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async getCollegesByAssessment(req, res, next) {
        try {
            const { url_key } = req.params;
            const colleges = await registrationService.getCollegesByAssessment(url_key);
            return sendResponse(res, {
                success: true,
                message: 'Colleges fetched successfully',
                data: colleges
            });
        } catch (error) {
            next(error);
        }
    }

    async getDesignationsByAssessment(req, res, next) {
        try {
            const { url_key } = req.params;
            const designations = await registrationService.getDesignationsByAssessment(url_key);
            return sendResponse(res, {
                success: true,
                message: 'Designations fetched successfully',
                data: designations
            });
        } catch (error) {
            next(error);
        }
    }

    async getAcademicOptions(req, res, next) {
        try {
            const { url_key } = req.params;
            const options = await registrationService.getAcademicOptions(url_key);
            return sendResponse(res, {
                success: true,
                message: 'Academic options fetched successfully',
                data: options
            });
        } catch (error) {
            next(error);
        }
    }

    async checkSessionExpired(req, res) {
        const candidateId = req.body && req.body.candidate_id;
        const draftToken = (req.cookies && req.cookies.candidate_draft_token) || (req.body && req.body.draft_token);
        
        if (!candidateId && !draftToken) {
            return { expired: false, candidate: null };
        }
        
        let candidate = null;
        let decoded = null;
        let finalDraftToken = draftToken;
        
        if (draftToken) {
            const jwt = require('jsonwebtoken');
            try {
                decoded = jwt.verify(draftToken, process.env.JWT_SECRET || 'access-secret');
                if (decoded) {
                    finalDraftToken = decoded.draft_token;
                    if (decoded.candidate_id) {
                        candidate = await candidateService.findByPk(decoded.candidate_id);
                    }
                }
            } catch (err) {
                res.clearCookie('candidate_draft_token', {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    sameSite: 'lax'
                });
                return { expired: true, message: 'Your session has expired. Please try again.' };
            }
        }
        
        if (!candidate && candidateId) {
            candidate = await candidateService.findByPk(candidateId);
        }
        if (!candidate && finalDraftToken) {
            candidate = await candidateService.findOne({ where: { draft_token: finalDraftToken } });
        }
        
        if (candidate) {
            const jwt = require('jsonwebtoken');
            const jwtToken = jwt.sign(
                {
                    candidate_id: candidate.candidate_id,
                    email: candidate.email,
                    draft_token: candidate.draft_token
                },
                process.env.JWT_SECRET || 'access-secret',
                { expiresIn: '24h' }
            );

            res.cookie('candidate_draft_token', jwtToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 24 * 60 * 60 * 1000
            });
            return { expired: false, candidate };
        }
        
        return { expired: false, candidate: null };
    }

    async savePersonal(req, res, next) {
        try {
            const sessionStatus = await this.checkSessionExpired(req, res);
            if (sessionStatus && sessionStatus.expired) {
                return res.status(200).json({
                    success: false,
                    code: 'SESSION_EXPIRED',
                    message: sessionStatus.message
                });
            }

            const draftToken = req.cookies && req.cookies.candidate_draft_token;
            const result = await registrationService.savePersonalCandidate({
                ...req.body,
                draft_token: draftToken
            });
            if (!result.success && result.code === 'EMAIL_EXISTS') {
                return res.status(200).json({
                    success: false,
                    code: 'EMAIL_EXISTS',
                    message: 'Candidate with this email already exists. Are you sure you want to update your profile?'
                });
            }

            if (result.success && result.draft_token) {
                const cand = await candidateService.findByPk(result.candidate_id);
                if (cand) {
                    const jwt = require('jsonwebtoken');
                    const jwtToken = jwt.sign(
                        {
                            candidate_id: cand.candidate_id,
                            email: cand.email,
                            draft_token: cand.draft_token
                        },
                        process.env.JWT_SECRET || 'access-secret',
                        { expiresIn: '24h' }
                    );
                    
                    res.cookie('candidate_draft_token', jwtToken, {
                        httpOnly: true,
                        secure: process.env.NODE_ENV === 'production',
                        sameSite: 'lax',
                        maxAge: 24 * 60 * 60 * 1000
                    });
                }
            }

            return sendResponse(res, {
                success: true,
                message: 'Personal details saved successfully',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async saveAcademic(req, res, next) {
        try {
            const sessionStatus = await this.checkSessionExpired(req, res);
            if (sessionStatus && sessionStatus.expired) {
                return res.status(200).json({
                    success: false,
                    code: 'SESSION_EXPIRED',
                    message: sessionStatus.message
                });
            }

            const result = await registrationService.saveAcademicCandidate(req.body);
            return sendResponse(res, {
                success: true,
                message: 'Academic details saved successfully',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async saveDocuments(req, res, next) {
        try {
            const sessionStatus = await this.checkSessionExpired(req, res);
            if (sessionStatus && sessionStatus.expired) {
                return res.status(200).json({
                    success: false,
                    code: 'SESSION_EXPIRED',
                    message: sessionStatus.message
                });
            }

            const resumeFile = req.files && req.files.resume ? req.files.resume[0] : null;
            const photoFile = req.files && req.files.profile_photo ? req.files.profile_photo[0] : null;

            const result = await registrationService.saveDocumentsCandidate({
                candidate_id: req.body.candidate_id,
                assessment_id: req.body.assessment_id,
                linkedin_url: req.body.linkedin_url,
                github_url: req.body.github_url,
                portfolio_url: req.body.portfolio_url,
                resumeFile,
                photoFile,
                is_submit: req.body.is_submit === 'true' || req.body.is_submit === true
            });

            // Clear draft token cookie on final successful submission
            if (req.body.is_submit === 'true' || req.body.is_submit === true) {
                res.clearCookie('candidate_draft_token', {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    sameSite: 'lax'
                });
            }

            return sendResponse(res, {
                success: true,
                message: 'Documents saved successfully',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async getDraftData(req, res, next) {
        try {
            const draftToken = req.cookies && req.cookies.candidate_draft_token;
            if (!draftToken) {
                return res.status(200).json({
                    success: false,
                    message: 'No draft token found'
                });
            }
 
            const sessionStatus = await this.checkSessionExpired(req, res);
            if (sessionStatus && sessionStatus.expired) {
                return res.status(200).json({
                    success: false,
                    code: 'SESSION_EXPIRED',
                    message: sessionStatus.message
                });
            }
 
            const assessmentId = req.query.assessment_id;
            let finalDraftToken = draftToken;
            if (draftToken) {
                const jwt = require('jsonwebtoken');
                try {
                    const decoded = jwt.verify(draftToken, process.env.JWT_SECRET || 'access-secret');
                    if (decoded && decoded.draft_token) {
                        finalDraftToken = decoded.draft_token;
                    }
                } catch (err) {
                    // Ignore, let it fall back
                }
            }

            const result = await registrationService.getDraftDataByToken(finalDraftToken, assessmentId);
            if (!result) {
                return res.status(200).json({
                    success: false,
                    message: 'Draft data not found'
                });
            }
 
            return sendResponse(res, {
                success: true,
                message: 'Draft data fetched successfully',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
 
    async verifyToken(req, res, next) {
        try {
            const { token, assessment_id } = req.body;
            if (!token) {
                return res.status(200).json({
                    success: false,
                    message: 'Token is required'
                });
            }
 
            const candidate = await registrationService.verifyDraftToken(token);
            if (!candidate) {
                return res.status(200).json({
                    success: false,
                    message: 'Invalid token. Please check your token and try again.'
                });
            }
 
            const acCandidateService = require('../../services/frontend/assessment/candidate');
            const acMapping = assessment_id ? await acCandidateService.findByAssessmentAndCandidate(Number(assessment_id), candidate.candidate_id) : null;
            if (!acMapping) {
                return res.status(200).json({
                    success: false,
                    message: 'Invalid token. Please check your token and try again.'
                });
            }
 
            // Check if already submitted
            const candidateStatusService = require('../../services/frontend/candidate/status');
            const submittedStatusId = await candidateStatusService.getStatusId('SUBMITTED') || 2;
            if (candidate.candidate_status_id === submittedStatusId) {
                const acCandidateService = require('../../services/frontend/assessment/candidate');
                const registrationNumber = await acCandidateService.getRegistrationNumber(candidate.candidate_id, assessment_id);
                return res.status(200).json({
                    success: false,
                    is_submitted: true,
                    registration_number: registrationNumber,
                    message: `seems your already done, this is you registration number: ${registrationNumber || ''}`
                });
            }
 
            const jwt = require('jsonwebtoken');
            const jwtToken = jwt.sign(
                {
                    candidate_id: candidate.candidate_id,
                    email: candidate.email,
                    draft_token: candidate.draft_token
                },
                process.env.JWT_SECRET || 'access-secret',
                { expiresIn: '24h' }
            );

            res.cookie('candidate_draft_token', jwtToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 24 * 60 * 60 * 1000
            });
 
            return sendResponse(res, {
                success: true,
                message: 'Token verified successfully',
                data: {
                    candidate_id: candidate.candidate_id
                }
            });
        } catch (error) {
            next(error);
        }
    }

    async clearSession(req, res, next) {
        try {
            const token = req.cookies?.candidate_draft_token;
            if (token) {
                const candidateTokenService = require('../../services/frontend/candidate/token');
                const jwt = require('jsonwebtoken');
                try {
                    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'access-secret');
                    if (decoded && decoded.candidate_id) {
                        await candidateTokenService.invalidateToken(token, decoded.candidate_id);
                    }
                } catch (err) {
                    // Ignore, proceed to clear cookie
                }
            }

            res.clearCookie('candidate_draft_token', {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax'
            });
            return sendResponse(res, {
                success: true,
                message: 'Session cookie cleared successfully'
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new RegistrationController();
