'use strict';

const { sendResponse } = require('../helpers/response');
const { ValidationError } = require('../utils/errors');
const Helper = require('../helpers/data');
const service = require('../services/assessmentCandidateViolationSummary');

class AssessmentCandidateViolationSummaryController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await service.get({ filters: req.body, page: parseInt(page) || 1, limit: parseInt(limit) || 10, sort_by, sort_dir });
            return sendResponse(res, { success: true, message: 'Fetched successfully', data });
        } catch (error) { next(error); }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const record = await service.getById(id);
            if (!record) throw new ValidationError('Record not found.');
            const data = record.toJSON();
            return sendResponse(res, { success: true, message: 'Fetched successfully', data });
        } catch (error) { next(error); }
    }

    async create(req, res, next) {
        try {
            const record = await service.create({ ...req.body });
            return sendResponse(res, { success: true, message: 'Created successfully.', data: record, statusCode: 201 });
        } catch (error) { next(error); }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            await service.update(id, { ...req.body });
            return sendResponse(res, { success: true, message: 'Updated successfully.' });
        } catch (error) { next(error); }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await service.delete(id);
            return sendResponse(res, { success: true, message: 'Deleted successfully.' });
        } catch (error) { next(error); }
    }

    async getViolationLogs(req, res, next) {
        try {
            const { candidate_paper_id, violation_type_id } = req.query;
            const logs = await service.getViolationLogs({ candidate_paper_id, violation_type_id });
            return sendResponse(res, { success: true, message: 'Logs fetched successfully', data: logs });
        } catch (error) { next(error); }
    }

    async getViolationConfig(req, res, next) {
        try {
            const candidatePaperId = req.params.id; // Decrypted by decryptId middleware
            if (!candidatePaperId) {
                throw new ValidationError('candidate_paper_id is required.');
            }
            const config = await service.getViolationConfig(candidatePaperId);
            return sendResponse(res, { success: true, message: 'Configuration fetched successfully.', data: config });
        } catch (error) { next(error); }
    }

    async triggerViolation(req, res, next) {
        try {
            const { candidate_paper_id, violation_code, violation_data } = req.body;
            if (!candidate_paper_id || !violation_code) {
                throw new ValidationError('candidate_paper_id and violation_code are required.');
            }
            const decryptedId = parseInt(await Helper.decryptValue(candidate_paper_id), 10);
            if (isNaN(decryptedId)) {
                throw new ValidationError('Invalid candidate_paper_id.');
            }
            const result = await service.logViolation(decryptedId, violation_code, violation_data);
            return sendResponse(res, { success: true, message: 'Violation logged successfully.', data: result });
        } catch (error) { next(error); }
    }

    async clearViolations(req, res, next) {
        try {
            const { candidate_paper_id } = req.params;
            if (!candidate_paper_id) {
                throw new ValidationError('candidate_paper_id is required.');
            }
            await service.clearViolations(parseInt(candidate_paper_id, 10));
            return sendResponse(res, { success: true, message: 'All violations cleared successfully.' });
        } catch (error) { next(error); }
    }
}

module.exports = new AssessmentCandidateViolationSummaryController();
