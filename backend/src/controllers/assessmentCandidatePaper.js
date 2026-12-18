'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const assessmentCandidatePaperService = require('../services/assessmentCandidatePaper');

class AssessmentCandidatePaperController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await assessmentCandidatePaperService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'candidate_paper_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Assessment candidate papers fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getDetail(req, res, next) {
        try {
            const { id } = req.params;
            const data = await assessmentCandidatePaperService.getDetailedResult(id);
            return sendResponse(res, {
                success: true,
                message: 'Assessment candidate detailed paper fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getStatusOptions(req, res, next) {
        try {
            const { ids } = { ...req.query, ...req.body };
            const data = await assessmentCandidatePaperService.getStatusOptions(ids);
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
            
            await assessmentCandidatePaperService.updatePaperStatus(ids, parseInt(status));
            return sendResponse(res, {
                success: true,
                message: 'Candidate paper statuses updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async updateSettings(req, res, next) {
        try {
            const { id } = req.params;
            const { candidate_start_time, candidate_end_time, status_id, candidate_date } = req.body;
            await assessmentCandidatePaperService.updateCandidatePaperSettings(id, {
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

    async extendTime(req, res, next) {
        try {
            const { id } = req.params;
            const { extra_minutes } = req.body;
            if (extra_minutes === undefined || extra_minutes === null || isNaN(parseInt(extra_minutes))) {
                throw new ValidationError('extra_minutes is required and must be a number.');
            }

            const result = await assessmentCandidatePaperService.extendCandidateTime(id, parseInt(extra_minutes));
            return sendResponse(res, {
                success: true,
                message: 'Candidate time extended successfully.',
                data: result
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
                const f = c.fileStore || {};
                const imgPath = f.file_path
                    ? `${baseUrl.replace(/\/$/, '')}/${f.file_path.replace(/^\//, '')}`
                    : null;
                return {
                    capture_id: c.capture_id,
                    candidate_paper_id: c.candidate_paper_id,
                    file_id: c.file_id,
                    created_at: c.created_at,
                    image_url: imgPath,
                    url: imgPath
                };
            });

            return sendResponse(res, {
                success: true,
                message: 'Captured images retrieved successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async clearCapturedImages(req, res, next) {
        try {
            const { candidatePaperId } = req.params;
            const { AssessmentCandidatePaperCapture, FileStore } = require('../models');

            const captures = await AssessmentCandidatePaperCapture.findAll({
                where: { candidate_paper_id: candidatePaperId }
            });

            const fileIds = captures.map(c => c.file_id).filter(id => id != null);

            await AssessmentCandidatePaperCapture.destroy({
                where: { candidate_paper_id: candidatePaperId }
            });

            if (fileIds.length > 0) {
                await FileStore.destroy({
                    where: { file_id: fileIds }
                });
            }

            return sendResponse(res, {
                success: true,
                message: 'Captured images cleared successfully.'
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new AssessmentCandidatePaperController();
