'use strict';

const { AssessmentTemplate } = require('../../models');

class AssessmentTemplateService {
    async getTemplateOptions() {
        const templates = await AssessmentTemplate.findAll({
            attributes: ['template_id', 'title'],
            order: [['title', 'ASC']],
            raw: true
        });
        return templates.map(t => ({
            value: String(t.template_id),
            label: t.title
        }));
    }
}

module.exports = new AssessmentTemplateService();
