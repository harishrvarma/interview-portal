'use strict';

const { QuestionType } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

class QuestionTypeService {
    async create(data) {
        const existing = await QuestionType.findOne({ where: { type_code: data.type_code } });
        if (existing) throw new ValidationError('Type code already exists.');
        return await QuestionType.create(data);
    }

    async update(id, data) {
        if (data.type_code) {
            const existing = await QuestionType.findOne({
                where: { type_code: data.type_code, question_type_id: { [Op.ne]: id } }
            });
            if (existing) throw new ValidationError('Type code already exists.');
        }
        return await QuestionType.update(data, { where: { question_type_id: id } });
    }

    async getById(id) {
        return await QuestionType.findByPk(id);
    }

    async delete(id) {
        try {
            return await QuestionType.destroy({ where: { question_type_id: id } });
        } catch (error) {
            if (error.name === 'SequelizeForeignKeyConstraintError') {
                throw new ValidationError('This record cannot be deleted because it is referenced by other records.');
            }
            throw error;
        }
    }

    async massDelete(ids) {
        const { sequelize } = require('../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await QuestionType.destroy({ where: { question_type_id: ids }, transaction });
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

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'question_type_id', sort_dir = 'DESC' }) {
        const where = {};
        coreService.applyFilters(where, [
            { type: 'number_range', column: 'question_type_id', value: filters.question_type_id },
            { type: 'multiselect',  column: 'type_code',        value: filters.type_code },
            { type: 'multiselect',  column: 'type_name',        value: filters.type_name },
            { type: 'multiselect',  column: 'status',           value: filters.status, cast: 'int' },
        ]);

        const ALLOWED = ['question_type_id', 'type_code', 'type_name', 'position', 'status'];
        const orderBy  = ALLOWED.includes(sort_by) ? sort_by : 'question_type_id';
        const orderDir = ['ASC', 'DESC'].includes(sort_dir.toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';
        const offset = (page - 1) * limit;

        const { rows, count } = await QuestionType.findAndCountAll({ where, limit, offset, order: [[orderBy, orderDir]] });
        const grid_rows = rows.map(r => { const raw = r.toJSON(); raw.id = raw.question_type_id; return raw; });

        return { grid_rows, pagination: { current_page: page, items_per_page: limit, total_items: count, total_pages: Math.ceil(count / limit) } };
    }
}

module.exports = new QuestionTypeService();
