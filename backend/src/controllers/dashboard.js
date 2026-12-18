'use strict';

const { sendResponse } = require('../helpers/response');
const dashboardService = require('../services/dashboard');

class DashboardController {
    async getDashboardData(req, res, next) {
        try {
            const data = await dashboardService.getDashboardStatsAndDrives();
            return sendResponse(res, {
                success: true,
                message: 'Dashboard data fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new DashboardController();
