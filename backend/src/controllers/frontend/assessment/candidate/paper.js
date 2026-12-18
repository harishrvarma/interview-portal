'use strict';

const { sendResponse } = require('../../../../helpers/response');
const { AppError } = require('../../../../utils/errors');
const candidatePaperService = require('../../../../services/frontend/assessment/candidate/paper');
const violationSummaryService = require('../../../../services/assessmentCandidateViolationSummary');

class CandidatePaperController {
    async getExamDetails(req, res, next) {
        try {
            const { url_key } = req.params;
            const candidateId = req.candidate.candidate_id;

            if (!url_key) {
                throw new AppError('URL key parameter is required.', 400);
            }

            const data = await candidatePaperService.getExamDetails(candidateId, url_key);

            return sendResponse(res, {
                success: true,
                message: 'Exam paper details retrieved successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async submitExam(req, res, next) {
        try {
            const { url_key, reason } = req.body;
            const submitForcefully = req.body?.["submit-forcefully"] === true || req.body?.["submit-forcefully"] === 'true';
            const candidateId = req.candidate.candidate_id;

            if (!url_key) {
                throw new AppError('URL key is required to submit the exam.', 400);
            }

            const data = await candidatePaperService.submitExam(candidateId, url_key, submitForcefully, reason);

            return sendResponse(res, {
                success: true,
                message: 'Exam submitted successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async startSection(req, res, next) {
        try {
            const { url_key } = req.params;
            const { section_id } = req.body;
            const candidateId = req.candidate.candidate_id;

            if (!url_key || !section_id) {
                throw new AppError('URL key and section ID are required.', 400);
            }

            const data = await candidatePaperService.startSection(candidateId, url_key, section_id);

            return sendResponse(res, {
                success: true,
                message: 'Section started successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async submitSection(req, res, next) {
        try {
            const { url_key } = req.params;
            const { section_id } = req.body;
            const candidateId = req.candidate.candidate_id;

            if (!url_key || !section_id) {
                throw new AppError('URL key and section ID are required.', 400);
            }

            const data = await candidatePaperService.submitSection(candidateId, url_key, section_id);

            return sendResponse(res, {
                success: true,
                message: 'Section submitted successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async heartbeat(req, res, next) {
        try {
            const { url_key } = req.params;
            const candidateId = req.candidate.candidate_id;

            if (!url_key) {
                throw new AppError('URL key parameter is required.', 400);
            }

            const data = await candidatePaperService.heartbeat(candidateId, url_key);

            return sendResponse(res, {
                success: true,
                message: 'Heartbeat recorded successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async runNodeCode(req, res, next) {
        try {
            const { code, testCases, configJson } = req.body;
            const questionService = require('../../../../services/question');
            const data = await questionService.runNodeCode(code, testCases, configJson);
            return sendResponse(res, {
                success: true,
                message: 'Code run execution completed successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getViolationConfig(req, res, next) {
        try {
            const { url_key } = req.params;
            const candidateId = req.candidate.candidate_id;

            if (!url_key) {
                throw new AppError('URL key parameter is required.', 400);
            }

            const candidatePaper = await candidatePaperService.resolveCandidatePaper(candidateId, url_key);
            const config = await violationSummaryService.getViolationConfig(candidatePaper.candidate_paper_id);

            return sendResponse(res, {
                success: true,
                message: 'Violation configuration retrieved successfully.',
                data: config
            });
        } catch (error) {
            next(error);
        }
    }

    async logViolation(req, res, next) {
        try {
            const { url_key } = req.params;
            const { violation_code, violation_data } = req.body;
            const candidateId = req.candidate.candidate_id;

            if (!url_key) {
                throw new AppError('URL key parameter is required.', 400);
            }
            if (!violation_code) {
                throw new AppError('Violation code is required.', 400);
            }

            const candidatePaper = await candidatePaperService.resolveCandidatePaper(candidateId, url_key);
            const result = await violationSummaryService.logViolation(candidatePaper.candidate_paper_id, violation_code, violation_data);

            return sendResponse(res, {
                success: true,
                message: 'Violation logged successfully.',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }

    async capturePhoto(req, res, next) {
        try {
            const { url_key } = req.params;
            const { image } = req.body;
            const candidateId = req.candidate.candidate_id;

            if (!url_key) {
                throw new AppError('URL key parameter is required.', 400);
            }
            if (!image) {
                throw new AppError('Image payload is required.', 400);
            }

            const candidatePaper = await candidatePaperService.resolveCandidatePaper(candidateId, url_key);
            const result = await candidatePaperService.saveCandidatePhotoCapture(candidatePaper.candidate_paper_id, image);

            return sendResponse(res, {
                success: true,
                message: 'Candidate photo captured and stored successfully.',
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CandidatePaperController();
