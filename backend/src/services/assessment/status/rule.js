'use strict';

const { AssessmentStatusRule, AssessmentStatus } = require('../../../models');
const coreService = require('../../core');
const { ValidationError } = require('../../../utils/errors');
const { Op } = require('sequelize');

class AssessmentStatusRuleService {
    async getOptions() {
        const rules = await AssessmentStatusRule.findAll({
            attributes: ['status_id', 'display_label'],
            order: [['display_label', 'ASC']],
            raw: true
        });
        const uniqueOptions = [];
        const seenLabels = new Set();
        for (const r of rules) {
            if (r.display_label && !seenLabels.has(r.display_label)) {
                seenLabels.add(r.display_label);
                uniqueOptions.push({
                    value: String(r.status_id),
                    label: r.display_label
                });
            }
        }
        return uniqueOptions;
    }

    async create(data) {
        const record = await AssessmentStatusRule.create(data);
        return record;
    }

    async update(id, data) {
        return await AssessmentStatusRule.update(data, { where: { status_id: id } });
    }

    async getById(id) {
        return await AssessmentStatusRule.findByPk(id, {
            include: [{ model: AssessmentStatus, as: 'status', attributes: ['status_id', 'display_label'] }]
        });
    }

    async delete(id) {
        return await AssessmentStatusRule.destroy({ where: { status_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'status_id', sort_dir = 'DESC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'status_id', value: filters.status_id },
            { type: 'multiselect', column: 'assessment_status_id', value: filters.assessment_status_id, cast: 'int' },
            { type: 'multiselect', column: 'assessment_timeframe', value: filters.assessment_timeframe },
            { type: 'multiselect', column: 'paper_timeframe', value: filters.paper_timeframe },
            { type: 'multiselect', column: 'configured_type', value: filters.configured_type },
            { type: 'text', column: 'display_label', value: filters.display_label },
            { type: 'text', column: 'description', value: filters.description },
            { type: 'text', column: 'bgcolor', value: filters.bgcolor }
        ]);

        const ALLOWED = ['status_id', 'assessment_status_id', 'assessment_timeframe', 'paper_timeframe', 'configured_type', 'display_label', 'description', 'bgcolor'];
        const orderBy = ALLOWED.includes(sort_by) ? sort_by : 'status_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        const offset = (page - 1) * limit;

        const { rows, count } = await AssessmentStatusRule.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]],
            include: [{ model: AssessmentStatus, as: 'status', attributes: ['status_id', 'display_label'] }]
        });

        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            raw.id = raw.status_id;
            raw.assessment_status = raw.status ? raw.status.display_label : '—';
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

module.exports = new AssessmentStatusRuleService();
