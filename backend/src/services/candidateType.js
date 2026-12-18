'use strict';

const { CandidateType } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class CandidateTypeService {
    async create(data) {
        const existing = await CandidateType.findOne({ where: { candidate_type_code: data.candidate_type_code } });
        if (existing) throw new ValidationError('Type code already exists.');
        return await CandidateType.create(data);
    }

    async update(id, data) {
        if (data.candidate_type_code) {
            const existing = await CandidateType.findOne({
                where: { candidate_type_code: data.candidate_type_code, candidate_type_id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('Type code already exists.');
        }
        return await CandidateType.update(data, { where: { candidate_type_id: id } });
    }

    async getById(id) {
        return await CandidateType.findByPk(id);
    }

    async delete(id) {
        return await CandidateType.destroy({ where: { candidate_type_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'candidate_type_id', sort_dir = 'DESC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'candidate_type_id',   value: filters.candidate_type_id },
            { type: 'multiselect',  column: 'candidate_type_code', value: filters.candidate_type_code },
            { type: 'multiselect',  column: 'candidate_type_name', value: filters.candidate_type_name },
            { type: 'multiselect',  column: 'is_active',           value: filters.is_active, cast: 'int' },
        ]);

        const ALLOWED = ['candidate_type_id', 'candidate_type_code', 'candidate_type_name', 'is_active'];
        const orderBy  = ALLOWED.includes(sort_by) ? sort_by : 'candidate_type_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        const offset = (page - 1) * limit;

        const { rows, count } = await CandidateType.findAndCountAll({ where, limit, offset, order: [[orderBy, orderDir]] });
        const grid_rows = rows.map(r => { const raw = r.toJSON(); raw.id = raw.candidate_type_id; return raw; });

        return { grid_rows, pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) } };
    }
}

module.exports = new CandidateTypeService();
