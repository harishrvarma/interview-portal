'use strict';

const { AssessmentCandidateStatus } = require('../../../../models');

const _cache = {};

class AssessmentCandidateStatusService {
    /**
     * Get the status_id for a given status_code.
     * Results are cached in memory to avoid repeated DB lookups.
     * @param {string} code - e.g. 'DRAFT', 'REGISTERED'
     * @returns {Promise<number|null>}
     */
    async getStatusIdByCode(code) {
        if (_cache[code] !== undefined) return _cache[code];
        const row = await AssessmentCandidateStatus.findOne({ where: { status_code: code } });
        _cache[code] = row ? row.status_id : null;
        return _cache[code];
    }
}

module.exports = new AssessmentCandidateStatusService();
