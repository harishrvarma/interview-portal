'use strict';

const questionPolicyService = require('../../services/question/policy');
const { sendResponse } = require('../../helpers/response');

class QuestionPolicyController {
    async getPolicies(req, res, next) {
        try {
            const { page = 1, limit = 10, sort_by = 'policy_id', sort_dir = 'DESC', filterValues = {} } = req.body;
            const data = await questionPolicyService.get({
                filters: filterValues,
                page: parseInt(page, 10),
                limit: parseInt(limit, 10),
                sort_by,
                sort_dir
            });
            return sendResponse(res, {
                success: true,
                message: 'Question policies fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getOptions(req, res, next) {
        try {
            const data = await questionPolicyService.getOptions();
            return sendResponse(res, {
                success: true,
                message: 'Options fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingleTab(req, res, next) {
        try {
            const { id, tabName } = req.params;
            const data = await questionPolicyService.getPolicyTab(id, tabName);
            return sendResponse(res, {
                success: true,
                message: 'Policy tab data fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async createPolicy(req, res, next) {
        try {
            const data = await questionPolicyService.create(req.body);
            return sendResponse(res, {
                success: true,
                message: 'Question policy created successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async updatePolicyTab(req, res, next) {
        try {
            const { id, tabName } = req.params;
            const data = await questionPolicyService.update(id, tabName, req.body);
            return sendResponse(res, {
                success: true,
                message: 'Question policy updated successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async deletePolicy(req, res, next) {
        try {
            const { id } = req.params;
            await questionPolicyService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Question policy deleted successfully'
            });
        } catch (error) {
            next(error);
        }
    }

    async massDelete(req, res, next) {
        try {
            const { ids, select_all, filters } = req.body;
            await questionPolicyService.massDelete({ ids, select_all, filters });
            return sendResponse(res, {
                success: true,
                message: 'Selected question policies deleted successfully'
            });
        } catch (error) {
            next(error);
        }
    }

    async checkPolicyAvailability(req, res, next) {
        try {
            const { id } = req.params;
            const data = await questionPolicyService.checkPolicyAvailability(id);
            return sendResponse(res, {
                success: true,
                message: 'Policy availability evaluated successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new QuestionPolicyController();
