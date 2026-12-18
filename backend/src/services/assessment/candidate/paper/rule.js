'use strict';

const { AssessmentCandidatePaperRule, AssessmentCandidatePaperStatus, AssessmentStatus } = require('../../../../models');
const coreService = require('../../../core');
const { ValidationError } = require('../../../../utils/errors');
const { Op } = require('sequelize');

class AssessmentCandidatePaperRuleService {
    async create(data) {
        const existing = await AssessmentCandidatePaperRule.findOne({
            where: {
                paper_timeframe_code: data.paper_timeframe_code,
                candidate_paper_status_id: data.candidate_paper_status_id,
                assessment_status_id: data.assessment_status_id
            }
        });
        if (existing) throw new ValidationError('Rule with this timeframe, candidate paper status, and assessment status combination already exists.');
        return await AssessmentCandidatePaperRule.create(data);
    }

    async update(id, data) {
        if (data.paper_timeframe_code && data.candidate_paper_status_id && data.assessment_status_id) {
            const existing = await AssessmentCandidatePaperRule.findOne({
                where: {
                    paper_timeframe_code: data.paper_timeframe_code,
                    candidate_paper_status_id: data.candidate_paper_status_id,
                    assessment_status_id: data.assessment_status_id,
                    rule_id: { [Op.ne]: id }
                }
            });
            if (existing) throw new ValidationError('Rule with this timeframe, candidate paper status, and assessment status combination already exists.');
        }
        return await AssessmentCandidatePaperRule.update(data, { where: { rule_id: id } });
    }

    async getById(id) {
        return await AssessmentCandidatePaperRule.findByPk(id, {
            include: [{
                model: AssessmentCandidatePaperStatus,
                as: 'paperStatus',
                attributes: ['status_id', 'status_code', 'display_label']
            }, {
                model: AssessmentStatus,
                as: 'assessmentStatus',
                attributes: ['status_id', 'status_code', 'display_label']
            }]
        });
    }

    async delete(id) {
        return await AssessmentCandidatePaperRule.destroy({ where: { rule_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'rule_id', sort_dir = 'ASC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'rule_id', value: filters.rule_id },
            { type: 'multiselect', column: 'paper_timeframe_code', value: filters.paper_timeframe_code },
            { type: 'multiselect', column: 'candidate_paper_status_id', value: filters.candidate_paper_status_id },
            { type: 'multiselect', column: 'assessment_status_id', value: filters.assessment_status_id },
            { type: 'multiselect', column: 'allow_entry', value: filters.allow_entry },
            { type: 'multiselect', column: 'can_modify_answers', value: filters.can_modify_answers },
            { type: 'multiselect', column: 'ui_severity_code', value: filters.ui_severity_code },
            { type: 'string', column: 'display_title', value: filters.display_title },
            { type: 'string', column: 'display_sub_message', value: filters.display_sub_message },
            { type: 'string', column: 'bgcolor', value: filters.bgcolor },
            { type: 'string', column: 'description', value: filters.description },
            { type: 'multiselect', column: 'is_active', value: filters.is_active }
        ]);

        const ALLOWED = ['rule_id', 'paper_timeframe_code', 'candidate_paper_status_id', 'assessment_status_id', 'allow_entry', 'can_modify_answers', 'ui_severity_code', 'display_title', 'bgcolor', 'description', 'is_active', 'created_at', 'updated_at'];
        const orderBy  = ALLOWED.includes(sort_by) ? sort_by : 'rule_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'ASC';
        const offset = (page - 1) * limit;

        const { rows, count } = await AssessmentCandidatePaperRule.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]],
            include: [{
                model: AssessmentCandidatePaperStatus,
                as: 'paperStatus',
                attributes: ['status_id', 'status_code', 'display_label']
            }, {
                model: AssessmentStatus,
                as: 'assessmentStatus',
                attributes: ['status_id', 'status_code', 'display_label']
            }]
        });

        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            raw.id = raw.rule_id;
            return raw;
        });

        return {
            grid_rows,
            pagination: {
                current_page: page,
                items_per_page: limit,
                total_items: count,
                total_pages: Math.ceil(count / limit)
            }
        };
    }
}

module.exports = new AssessmentCandidatePaperRuleService();
