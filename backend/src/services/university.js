'use strict';

const { University } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class UniversityService {
    async create(data) {
        const existing = await University.findOne({ where: { university_name: data.university_name } });
        if (existing) throw new ValidationError('University with this name already exists.');
        return await University.create(data);
    }

    async update(id, data) {
        if (data.university_name) {
            const existing = await University.findOne({
                where: { university_name: data.university_name, university_id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('University with this name already exists.');
        }
        return await University.update(data, { where: { university_id: id } });
    }

    async getById(id) {
        return await University.findByPk(id);
    }

    async delete(id) {
        return await University.destroy({ where: { university_id: id } });
    }

    async massDelete(ids) {
        const { sequelize } = require('../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await University.destroy({ where: { university_id: ids }, transaction });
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
        const rows = await University.findAll({
            attributes: ['university_id', 'university_name'],
            order: [['university_name', 'ASC']],
            raw: true
        });
        return rows.map(r => ({ value: String(r.university_id), label: r.university_name }));
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'university_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'university_id',   value: filters.university_id },
            { type: 'multiselect',  column: 'university_name', value: filters.university_name },
        ]);

        const ALLOWED   = ['university_id', 'university_name'];
        const orderBy   = ALLOWED.includes(sort_by) ? sort_by : 'university_id';
        const orderDir  = ['ASC', 'DESC'].includes((sort_dir || '').toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        const offset    = (page - 1) * limit;

        const { rows, count } = await University.findAndCountAll({ where, limit, offset, order: [[orderBy, orderDir]] });
        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            raw.id = raw.university_id;
            return raw;
        });

        return {
            grid_rows,
            pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) }
        };
    }
}

module.exports = new UniversityService();
