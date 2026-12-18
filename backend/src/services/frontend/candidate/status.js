'use strict';

const { CandidateStatus } = require('../../../models');

class CandidateStatusService {
    async getStatusId(code) {
        if (!code) return null;
        const status = await CandidateStatus.findOne({
            where: { status_code: code.trim().toUpperCase() }
        });
        return status ? status.status_id : null;
    }
}

module.exports = new CandidateStatusService();
