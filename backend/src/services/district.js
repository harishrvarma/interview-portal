'use strict';

const { District } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class DistrictService {
    async create(data) {
        const existing = await District.findOne({ where: { district_name: data.district_name } });
        if (existing) throw new ValidationError('District with this name already exists.');
        return await District.create(data);
    }

    async update(id, data) {
        if (data.district_name) {
            const existing = await District.findOne({
                where: { district_name: data.district_name, district_id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('District with this name already exists.');
        }
        return await District.update(data, { where: { district_id: id } });
    }

    async getById(id) {
        return await District.findByPk(id);
    }

    async delete(id) {
        return await District.destroy({ where: { district_id: id } });
    }

    async massDelete(ids) {
        const { sequelize } = require('../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await District.destroy({ where: { district_id: ids }, transaction });
            await transaction.commit();
            return { deletedCount };
        } catch (error) {
            await transaction.rollback();
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw new ValidationError('Some of the selected records cannot be deleted because they are referenced by other records.');
            }
            throw error;
        }
    }

    async getOptions() {
        const rows = await District.findAll({
            attributes: ['district_id', 'district_name'],
            order: [['district_name', 'ASC']],
            raw: true
        });
        return rows.map(r => ({ value: String(r.district_id), label: r.district_name }));
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'district_id', sort_dir = 'ASC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'district_id',   value: filters.district_id },
            { type: 'multiselect',  column: 'district_name', value: filters.district_name },
        ]);

        const ALLOWED   = ['district_id', 'district_name'];
        const orderBy   = ALLOWED.includes(sort_by) ? sort_by : 'district_id';
        const orderDir  = ['ASC', 'DESC'].includes((sort_dir || '').toUpperCase()) ? sort_dir.toUpperCase() : 'ASC';
        const offset    = (page - 1) * limit;

        const { rows, count } = await District.findAndCountAll({ where, limit, offset, order: [[orderBy, orderDir]] });
        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            raw.id = raw.district_id;
            return raw;
        });

        return {
            grid_rows,
            pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) }
        };
    }
}

module.exports = new DistrictService();
