'use strict';

const { AdminRole } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class AdminRoleService {
    async getRoleOptions() {
        const roles = await AdminRole.findAll({
            attributes: ['role_id', 'name'],
            order: [['name', 'ASC']],
            raw: true
        });
        return roles.map(r => ({
            value: String(r.role_id),
            label: r.name
        }));
    }

    async create(data) {
        const existing = await AdminRole.findOne({ where: { name: data.name } });
        if (existing) {
            throw new ValidationError('Role with this name already exists.');
        }
        return await AdminRole.create(data);
    }

    async update(id, data) {
        if (data.name) {
            const existing = await AdminRole.findOne({
                where: {
                    name: data.name,
                    role_id: { [Op.ne]: id }
                }
            });
            if (existing) {
                throw new ValidationError('Role with this name already exists.');
            }
        }
        return await AdminRole.update(data, { where: { role_id: id } });
    }

    async getById(id) {
        return await AdminRole.findByPk(id);
    }

    async delete(id) {
        return await AdminRole.destroy({ where: { role_id: id } });
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'role_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'role_id',     value: filters.role_id || filters.id },
            { type: 'text',         column: 'name',        value: filters.name },
            { type: 'text',         column: 'description', value: filters.description }
        ]);

        const ALLOWED_SORT_FIELDS = ['role_id', 'name', 'description', 'created_at', 'updated_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const orderBy  = ALLOWED_SORT_FIELDS.includes(sort_by)              ? sort_by              : 'role_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await AdminRole.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.role_id;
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

module.exports = new AdminRoleService();
