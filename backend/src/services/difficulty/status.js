'use strict';

const { DifficultyStatus } = require('../../models');
const coreService = require('../core');
const { ValidationError } = require('../../utils/errors');
const { Op } = require('sequelize');

class DifficultyStatusService {
    async create(data) {
        const existing = await DifficultyStatus.findOne({ where: { code: data.code } });
        if (existing) throw new ValidationError('Difficulty code already exists.');
        return await DifficultyStatus.create(data);
    }

    async update(id, data) {
        if (data.code) {
            const existing = await DifficultyStatus.findOne({
                where: { code: data.code, difficulty_status_id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('Difficulty code already exists.');
        }
        return await DifficultyStatus.update(data, { where: { difficulty_status_id: id } });
    }

    async getById(id) {
        return await DifficultyStatus.findByPk(id);
    }

    async delete(id) {
        try {
            return await DifficultyStatus.destroy({ where: { difficulty_status_id: id } });
        } catch (error) {
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw new ValidationError('This record cannot be deleted because it is referenced by other records.');
            }
            throw error;
        }
    }

    async massDelete(ids) {
        const { sequelize } = require('../../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await DifficultyStatus.destroy({ where: { difficulty_status_id: ids }, transaction });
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

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'difficulty_status_id', sort_dir = 'DESC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'difficulty_status_id', value: filters.difficulty_status_id },
            { type: 'multiselect',  column: 'code',                 value: filters.code },
            { type: 'multiselect',  column: 'display_label',        value: filters.display_label },
            { type: 'text',         column: 'bgcolor',              value: filters.bgcolor },
            { type: 'text',         column: 'description',          value: filters.description },
            { type: 'number_range', column: 'default_marks',        value: filters.default_marks },
            { type: 'number_range', column: 'default_time',         value: filters.default_time },
        ]);

        const ALLOWED = ['difficulty_status_id', 'code', 'display_label', 'position', 'bgcolor', 'description', 'default_marks', 'default_time'];
        const orderBy  = ALLOWED.includes(sort_by) ? sort_by : 'difficulty_status_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        const offset = (page - 1) * limit;

        const { rows, count } = await DifficultyStatus.findAndCountAll({ where, limit, offset, order: [[orderBy, orderDir]] });
        const grid_rows = rows.map(r => { const raw = r.toJSON(); raw.id = raw.difficulty_status_id; return raw; });

        return { grid_rows, pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) } };
    }
}

module.exports = new DifficultyStatusService();
