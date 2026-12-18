'use strict';

const { AssessmentCandidateStatus } = require('../../../models');

class AssessmentCandidateStatusService {
    async getCandidateStatusOptions() {
        const statuses = await AssessmentCandidateStatus.findAll({
            attributes: ['status_id', 'display_label'],
            order: [['position', 'ASC']],
            raw: true
        });
        return statuses.map(s => ({
            value: String(s.status_id),
            label: s.display_label
        }));
    }
}

module.exports = new AssessmentCandidateStatusService();
