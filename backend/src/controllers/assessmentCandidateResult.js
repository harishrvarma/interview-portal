'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const assessmentCandidateResultService = require('../services/assessmentCandidateResult');

class AssessmentCandidateResultController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await assessmentCandidateResultService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'result_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Assessment candidate results fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getDetail(req, res, next) {
        try {
            const { id } = req.params;
            const data = await assessmentCandidateResultService.getDetailedResult(id);
            return sendResponse(res, {
                success: true,
                message: 'Assessment candidate detailed result fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getStatusOptions(req, res, next) {
        try {
            const { ids } = { ...req.query, ...req.body };
            const data = await assessmentCandidateResultService.getStatusOptions(ids);
            return sendResponse(res, {
                success: true,
                message: 'Status options fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async massUpdateStatus(req, res, next) {
        try {
            const { ids } = req.body;
            let status = req.body.status;
            if (status === undefined || status === null) {
                status = req.body.payload?.status;
            }
            if (!ids || !Array.isArray(ids)) {
                throw new ValidationError('ids array is required.');
            }
            if (status === undefined || status === null) {
                throw new ValidationError('status is required.');
            }

            await assessmentCandidateResultService.updatePaperStatus(ids, parseInt(status));
            return sendResponse(res, {
                success: true,
                message: 'Candidate paper statuses updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async getResultStatusOptions(req, res, next) {
        try {
            const { ids } = { ...req.query, ...req.body };
            const data = await assessmentCandidateResultService.getResultStatusOptions(ids);
            return sendResponse(res, {
                success: true,
                message: 'Result status options fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async massUpdateResultStatus(req, res, next) {
        try {
            const { ids } = req.body;
            let status = req.body.status;
            if (status === undefined || status === null || status === '') {
                status = req.body.payload?.status ?? req.body.payload?.status_id ?? req.body.payload?.result_status_id;
            }
            if (!ids || !Array.isArray(ids)) {
                throw new ValidationError('ids array is required.');
            }
            if (status === undefined || status === null || status === '') {
                throw new ValidationError('Result status is required.');
            }

            await assessmentCandidateResultService.updateResultStatus(ids, parseInt(status));
            return sendResponse(res, {
                success: true,
                message: 'Candidate result statuses updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async updateSettings(req, res, next) {
        try {
            const { id } = req.params;
            const { candidate_start_time, candidate_end_time, status_id, candidate_date } = req.body;
            await assessmentCandidateResultService.updateCandidatePaperSettings(id, {
                candidate_start_time,
                candidate_end_time,
                status_id,
                candidate_date
            });
            return sendResponse(res, {
                success: true,
                message: 'Candidate paper settings updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async getCapturedImages(req, res, next) {
        try {
            const { candidatePaperId } = req.params;
            const { AssessmentCandidatePaperCapture, FileStore } = require('../models');

            const captures = await AssessmentCandidatePaperCapture.findAll({
                where: { candidate_paper_id: candidatePaperId },
                include: [{ model: FileStore, as: 'fileStore', attributes: ['file_id', 'file_name', 'file_path'] }],
                order: [['created_at', 'ASC']]
            });

            const baseUrl = process.env.BACKEND_BASE_URL || 'http://localhost:3399';
            const data = captures.map(c => {
                const file = c.fileStore || {};
                return {
                    capture_id: c.capture_id,
                    file_id: c.file_id,
                    file_name: file.file_name,
                    file_path: file.file_path,
                    url: file.file_path ? `${baseUrl}/${file.file_path}` : null,
                    created_at: c.created_at
                };
            });

            return sendResponse(res, {
                success: true,
                message: 'Captured images fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async clearCapturedImages(req, res, next) {
        try {
            const { candidatePaperId } = req.params;
            const violationSummaryService = require('../services/assessmentCandidateViolationSummary');

            await violationSummaryService.deleteCapturedImages(candidatePaperId);

            return sendResponse(res, {
                success: true,
                message: 'All captured images cleared successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async extendTime(req, res, next) {
        try {
            const { id } = req.params;
            const { extra_minutes } = req.body;

            if (!extra_minutes || isNaN(parseInt(extra_minutes)) || parseInt(extra_minutes) <= 0) {
                throw new ValidationError('extra_minutes must be a positive number.');
            }

            const result = await assessmentCandidateResultService.extendCandidateTime(id, parseInt(extra_minutes));

            // Emit socket event to candidate's live room so their timer updates immediately
            const { getIo } = require('../config/socket');
            const io = getIo();
            if (io) {
                const roomName = `candidate-paper-${id}`;
                io.to(roomName).emit('time_extended', {
                    extra_time_minutes: result.extra_time_minutes,
                    duration_minutes: result.duration_minutes,
                    exam_end_at: result.exam_end_at
                });
            }

            return sendResponse(res, {
                success: true,
                message: `Extra ${extra_minutes} minute(s) granted to candidate successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AssessmentCandidateResultController();
