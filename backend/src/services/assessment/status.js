'use strict';

const { AssessmentStatus } = require('../../models');

class AssessmentStatusService {
    async getStatusOptions() {
        const statuses = await AssessmentStatus.findAll({
            attributes: ['status_id', 'display_label', 'next_status_ids', 'is_default'],
            order: [['position', 'ASC']],
            raw: true
        });
        return statuses.map(s => ({
            value: String(s.status_id),
            label: s.display_label,
            next_status_ids: Array.isArray(s.next_status_ids) ? s.next_status_ids.map(Number) : [],
            is_default: Boolean(s.is_default)
        }));
    }
}

module.exports = new AssessmentStatusService();
