'use strict';

const { sendResponse } = require('../../../../helpers/response');
const { AppError } = require('../../../../utils/errors');
const candidateAnswerService = require('../../../../services/frontend/assessment/candidate/answer');

class CandidateAnswerController {
    async saveAnswer(req, res, next) {
        try {
            const { url_key, paper_question_id, answer_json, answer_text, visited, mark_as_review } = req.body || {};
            const submitForcefully = req.body?.["submit-forcefully"] === true || req.body?.["submit-forcefully"] === 'true';
            const candidateId = req.candidate.candidate_id;

            if (!url_key) {
                throw new AppError('url_key is required.', 400);
            }
            if (!paper_question_id) {
                throw new AppError('paper_question_id is required.', 400);
            }

            const data = await candidateAnswerService.saveAnswer(
                candidateId,
                url_key,
                parseInt(paper_question_id),
                answer_json,
                answer_text,
                submitForcefully,
                visited,
                mark_as_review
            );

            return sendResponse(res, {
                success: true,
                message: 'Answer saved successfully.',
                data
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CandidateAnswerController();
