'use strict';

const { AssessmentViolationType, AssessmentService } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class AssessmentViolationTypeService {
    async create(data) {
        const existing = await AssessmentViolationType.findOne({ where: { violation_code: data.violation_code } });
        if (existing) throw new ValidationError('Violation code already exists.');

        const transaction = await AssessmentViolationType.sequelize.transaction();
        try {
            const record = await AssessmentViolationType.create(data, { transaction });
            if (data.service_ids && Array.isArray(data.service_ids)) {
                await record.setServices(data.service_ids, { transaction });
            }
            await transaction.commit();
            return record;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async update(id, data) {
        if (data.violation_code) {
            const existing = await AssessmentViolationType.findOne({
                where: { violation_code: data.violation_code, violation_type_id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('Violation code already exists.');
        }

        const transaction = await AssessmentViolationType.sequelize.transaction();
        try {
            await AssessmentViolationType.update(data, { where: { violation_type_id: id }, transaction });
            const record = await AssessmentViolationType.findByPk(id, { transaction });
            if (record && data.service_ids !== undefined && Array.isArray(data.service_ids)) {
                await record.setServices(data.service_ids, { transaction });
            }
            await transaction.commit();
            return record;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    async getById(id) {
        return await AssessmentViolationType.findByPk(id, {
            include: [{
                model: AssessmentService,
                as: 'services',
                attributes: ['service_id', 'service_code', 'service_name'],
                through: { attributes: [] }
            }]
        });
    }

    async delete(id) {
        return await AssessmentViolationType.destroy({ where: { violation_type_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'violation_type_id', sort_dir = 'DESC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'violation_type_id',   value: filters.violation_type_id },
            { type: 'multiselect',  column: 'violation_code',      value: filters.violation_code },
            { type: 'multiselect',  column: 'violation_name',      value: filters.violation_name },
            { type: 'multiselect',  column: 'is_active',           value: filters.is_active, cast: 'int' },
        ]);

        // Filter by mapped services using subquery
        if (filters.services && (Array.isArray(filters.services) ? filters.services.length > 0 : filters.services)) {
            const serviceIds = Array.isArray(filters.services) ? filters.services : [filters.services];
            where.violation_type_id = {
                [Op.in]: AssessmentViolationType.sequelize.literal(`(
                    SELECT violation_type_id 
                    FROM assessment_service_violation_map 
                    WHERE service_id IN (${serviceIds.map(id => parseInt(id, 10)).join(',')})
                )`)
            };
        }

        const ALLOWED = ['violation_type_id', 'violation_code', 'violation_name', 'is_active'];
        const orderBy  = ALLOWED.includes(sort_by) ? sort_by : 'violation_type_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        const offset = (page - 1) * limit;

        const { rows, count } = await AssessmentViolationType.findAndCountAll({
            where,
            include: [{
                model: AssessmentService,
                as: 'services',
                attributes: ['service_id', 'service_code', 'service_name'],
                through: { attributes: [] }
            }],
            limit,
            offset,
            order: [[orderBy, orderDir]],
            distinct: true
        });
        
        const grid_rows = rows.map(r => { const raw = r.toJSON(); raw.id = raw.violation_type_id; return raw; });

        return { grid_rows, pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) } };
    }
}

module.exports = new AssessmentViolationTypeService();
