'use strict';

const { AssessmentService } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class AssessmentServiceService {
    async create(data) {
        const existing = await AssessmentService.findOne({ where: { service_code: data.service_code } });
        if (existing) throw new ValidationError('Service code already exists.');
        return await AssessmentService.create(data);
    }

    async update(id, data) {
        if (data.service_code) {
            const existing = await AssessmentService.findOne({
                where: { service_code: data.service_code, service_id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('Service code already exists.');
        }
        return await AssessmentService.update(data, { where: { service_id: id } });
    }

    async getById(id) {
        return await AssessmentService.findByPk(id);
    }

    async delete(id) {
        return await AssessmentService.destroy({ where: { service_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'service_id', sort_dir = 'DESC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'service_id',   value: filters.service_id },
            { type: 'multiselect',  column: 'service_code', value: filters.service_code },
            { type: 'multiselect',  column: 'service_name', value: filters.service_name },
            { type: 'multiselect',  column: 'is_active',    value: filters.is_active, cast: 'int' },
        ]);

        const sequelize = AssessmentService.sequelize;
        const ALLOWED = ['service_id', 'service_code', 'service_name', 'is_active', 'violation_types_count'];
        let orderBy;
        if (sort_by === 'violation_types_count') {
            orderBy = sequelize.literal('violation_types_count');
        } else {
            orderBy = ALLOWED.includes(sort_by) ? sort_by : 'service_id';
        }
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        const offset = (page - 1) * limit;

        const { rows, count } = await AssessmentService.findAndCountAll({
            attributes: {
                include: [
                    [
                        sequelize.literal(`(
                            SELECT COUNT(*)
                            FROM assessment_service_violation_map AS map
                            WHERE map.service_id = AssessmentService.service_id
                        )`),
                        'violation_types_count'
                    ]
                ]
            },
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });
        const grid_rows = rows.map(r => { const raw = r.toJSON(); raw.id = raw.service_id; return raw; });

        return { grid_rows, pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) } };
    }
}

module.exports = new AssessmentServiceService();
