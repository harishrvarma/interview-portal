'use strict';

const { AssessmentType } = require('../../models');

class AssessmentTypeService {
    async getOptions() {
        const types = await AssessmentType.findAll({
            where: { is_active: 1 },
            attributes: ['id', 'type_code', 'display_label'],
            order: [['display_label', 'ASC']],
            raw: true
        });
        return types.map(t => ({
            value: String(t.id),
            label: t.display_label,
            type_code: t.type_code
        }));
    }
}

module.exports = new AssessmentTypeService();
