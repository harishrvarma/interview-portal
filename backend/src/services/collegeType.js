'use strict';

const { CollegeType } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class CollegeTypeService {
    async create(data) {
        const existing = await CollegeType.findOne({ where: { type_name: data.type_name } });
        if (existing) throw new ValidationError('College type with this name already exists.');
        return await CollegeType.create(data);
    }

    async update(id, data) {
        if (data.type_name) {
            const existing = await CollegeType.findOne({
                where: { type_name: data.type_name, college_type_id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('College type with this name already exists.');
        }
        return await CollegeType.update(data, { where: { college_type_id: id } });
    }

    async getById(id) {
        return await CollegeType.findByPk(id);
    }

    async delete(id) {
        return await CollegeType.destroy({ where: { college_type_id: id } });
    }

    async massDelete(ids) {
        const { sequelize } = require('../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await CollegeType.destroy({ where: { college_type_id: ids }, transaction });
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
        const rows = await CollegeType.findAll({
            attributes: ['college_type_id', 'type_name'],
            order: [['type_name', 'ASC']],
            raw: true
        });
        return rows.map(r => ({ value: String(r.college_type_id), label: r.type_name }));
    }

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'college_type_id', sort_dir = 'ASC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'college_type_id', value: filters.college_type_id },
            { type: 'multiselect',  column: 'type_name',       value: filters.type_name },
        ]);

        const ALLOWED   = ['college_type_id', 'type_name'];
        const orderBy   = ALLOWED.includes(sort_by) ? sort_by : 'college_type_id';
        const orderDir  = ['ASC', 'DESC'].includes((sort_dir || '').toUpperCase()) ? sort_dir.toUpperCase() : 'ASC';
        const offset    = (page - 1) * limit;

        const { rows, count } = await CollegeType.findAndCountAll({ where, limit, offset, order: [[orderBy, orderDir]] });
        const grid_rows = rows.map(r => {
            const raw = r.toJSON();
            raw.id = raw.college_type_id;
            return raw;
        });

        return {
            grid_rows,
            pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) }
        };
    }
}

module.exports = new CollegeTypeService();
