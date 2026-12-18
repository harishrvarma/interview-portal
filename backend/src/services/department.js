'use strict';

const { Department } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class DepartmentService {
    async getDepartmentOptions() {
        const departments = await Department.findAll({
            attributes: ['department_id', 'name'],
            order: [['name', 'ASC']],
            raw: true
        });
        return departments.map(d => ({
            value: String(d.department_id),
            label: d.name
        }));
    }

    async create(data) {
        const existing = await Department.findOne({ where: { name: data.name } });
        if (existing) {
            throw new ValidationError('Department with this name already exists.');
        }
        return await Department.create(data);
    }

    async update(id, data) {
        if (data.name) {
            const existing = await Department.findOne({
                where: {
                    name: data.name,
                    department_id: { [Op.ne]: id }
                }
            });
            if (existing) {
                throw new ValidationError('Department with this name already exists.');
            }
        }
        return await Department.update(data, { where: { department_id: id } });
    }

    async getById(id) {
        return await Department.findByPk(id);
    }

    async delete(id) {
        return await Department.destroy({ where: { department_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'department_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'department_id', value: filters.department_id || filters.id },
            { type: 'multiselect',  column: 'name',          value: filters.department_name || filters.name }
        ]);

        const ALLOWED_SORT_FIELDS = ['department_id', 'department_name', 'name', 'created_at', 'update_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const sortByField = sort_by === 'department_name' ? 'name' : sort_by;
        const orderBy  = ALLOWED_SORT_FIELDS.includes(sortByField)               ? sortByField               : 'department_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase())  ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await Department.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.department_id;
            raw.department_name = raw.name;
            return raw;
        });

        return {
            grid_rows: formattedRows,
            pagination: {
                current_page:   page,
                items_per_page: limit,
                total_items:    count,
                total_pages:    Math.ceil(count / limit)
            }
        };
    }
}

module.exports = new DepartmentService();
