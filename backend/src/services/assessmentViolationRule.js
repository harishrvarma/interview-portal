'use strict';

const { AssessmentViolationRule, Assessment, AssessmentViolationType } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class AssessmentViolationRuleService {
    async create(data) {
        const existing = await AssessmentViolationRule.findOne({
            where: {
                assessment_id: data.assessment_id || null,
                violation_type_id: data.violation_type_id
            }
        });
        if (existing) throw new ValidationError('A rule already exists for this Assessment and Violation Type combination.');
        return await AssessmentViolationRule.create(data);
    }

    async update(id, data) {
        if (data.assessment_id !== undefined || data.violation_type_id !== undefined) {
            const current = await this.getById(id);
            if (current) {
                const checkAssessmentId = data.assessment_id !== undefined ? data.assessment_id : current.assessment_id;
                const checkViolationTypeId = data.violation_type_id !== undefined ? data.violation_type_id : current.violation_type_id;

                const existing = await AssessmentViolationRule.findOne({
                    where: {
                        assessment_id: checkAssessmentId || null,
                        violation_type_id: checkViolationTypeId,
                        violation_rule_id: { [Op.ne]: id }
                    }
                });
                if (existing) throw new ValidationError('A rule already exists for this Assessment and Violation Type combination.');
            }
        }
        return await AssessmentViolationRule.update(data, { where: { violation_rule_id: id } });
    }

    async getById(id) {
        return await AssessmentViolationRule.findByPk(id, {
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title', 'assessment_code']
                },
                {
                    model: AssessmentViolationType,
                    as: 'violationType',
                    attributes: ['violation_type_id', 'violation_name', 'violation_code']
                }
            ]
        });
    }

    async delete(id) {
        return await AssessmentViolationRule.destroy({ where: { violation_rule_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'violation_rule_id', sort_dir = 'DESC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'violation_rule_id',      value: filters.violation_rule_id },
            { type: 'multiselect',  column: 'assessment_id',          value: filters.assessment_id, cast: 'int' },
            { type: 'multiselect',  column: 'violation_type_id',      value: filters.violation_type_id, cast: 'int' },
            { type: 'number_range', column: 'warning_threshold',      value: filters.warning_threshold },
            { type: 'number_range', column: 'lock_threshold',         value: filters.lock_threshold },
            { type: 'number_range', column: 'auto_submit_threshold',  value: filters.auto_submit_threshold },
        ]);

        if (filters.violation_code !== undefined && filters.violation_code !== "") {
            where['$violationType.violation_code$'] = {
                [Op.like]: `%${filters.violation_code}%`
            };
        }

        let order;
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        if (sort_by === 'violation_code') {
            order = [[{ model: AssessmentViolationType, as: 'violationType' }, 'violation_code', orderDir]];
        } else {
            const ALLOWED = ['violation_rule_id', 'assessment_id', 'violation_type_id', 'warning_threshold', 'lock_threshold', 'auto_submit_threshold'];
            const orderBy = ALLOWED.includes(sort_by) ? sort_by : 'violation_rule_id';
            order = [[orderBy, orderDir]];
        }
        const offset = (page - 1) * limit;

        const { rows, count } = await AssessmentViolationRule.findAndCountAll({
            where,
            include: [
                {
                    model: Assessment,
                    as: 'assessment',
                    attributes: ['assessment_id', 'title', 'assessment_code']
                },
                {
                    model: AssessmentViolationType,
                    as: 'violationType',
                    attributes: ['violation_type_id', 'violation_name', 'violation_code']
                }
            ],
            limit,
            offset,
            order,
            distinct: true
        });

        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            raw.id = raw.violation_rule_id;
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

module.exports = new AssessmentViolationRuleService();
