'use strict';

const { Designation } = require('../../models');
const coreService = require('../core');
const { ValidationError } = require('../../utils/errors');
const { Op } = require('sequelize');

class DesignationService {
    async getDesignationOptions() {
        const designations = await Designation.findAll({
            attributes: ['designation_id', 'name', 'is_technical'],
            order: [['name', 'ASC']],
            raw: true
        });
        return designations.map(d => ({
            value: String(d.designation_id),
            label: d.name,
            is_technical: d.is_technical
        }));
    }

    async create(data) {
        const existing = await Designation.findOne({ where: { name: data.name } });
        if (existing) {
            throw new ValidationError('Designation with this name already exists.');
        }
        return await Designation.create(data);
    }

    async update(id, data) {
        if (data.name) {
            const existing = await Designation.findOne({
                where: {
                    name: data.name,
                    designation_id: { [Op.ne]: id }
                }
            });
            if (existing) {
                throw new ValidationError('Designation with this name already exists.');
            }
        }
        return await Designation.update(data, { where: { designation_id: id } });
    }

    async getById(id) {
        return await Designation.findByPk(id);
    }

    async delete(id) {
        return await Designation.destroy({ where: { designation_id: id } });
    }

    async massDelete(ids) {
        const { sequelize } = require('../../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await Designation.destroy({ where: { designation_id: ids }, transaction });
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

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'designation_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'designation_id', value: filters.designation_id || filters.id },
            { type: 'text',         column: 'name',           value: filters.designation_name || filters.name },
            { type: 'multiselect',  column: 'is_technical',   value: filters.is_technical || filters.status, cast: 'int' }
        ]);

        const ALLOWED_SORT_FIELDS = ['designation_id', 'designation_name', 'name', 'is_technical', 'created_at', 'update_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const sortByField = sort_by === 'designation_name' ? 'name' : sort_by;
        const orderBy  = ALLOWED_SORT_FIELDS.includes(sortByField)               ? sortByField               : 'designation_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase())  ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await Designation.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.designation_id;
            raw.designation_name = raw.name;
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

module.exports = new DesignationService();
