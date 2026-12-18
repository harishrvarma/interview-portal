'use strict';

const { College, University, District, CollegeType } = require('../models');
const coreService = require('./core');
const { ValidationError } = require('../utils/errors');
const { Op } = require('sequelize');

const COLLEGE_INCLUDES = [
    { model: University,   as: 'university',   attributes: ['university_id', 'university_name'] },
    { model: District,     as: 'district',     attributes: ['district_id',   'district_name'] },
    { model: CollegeType,  as: 'collegeType',  attributes: ['college_type_id', 'type_name'] },
];

class CollegeService {
    async create(data) {
        const existing = await College.findOne({ where: { name: data.name } });
        if (existing) {
            throw new ValidationError('College with this name already exists.');
        }
        return await College.create(data);
    }

    async update(id, data) {
        if (data.name) {
            const existing = await College.findOne({
                where: {
                    name: data.name,
                    college_id: { [Op.ne]: id }
                }
            });
            if (existing) {
                throw new ValidationError('College with this name already exists.');
            }
        }
        return await College.update(data, { where: { college_id: id } });
    }

    async getById(id) {
        return await College.findByPk(id, { include: COLLEGE_INCLUDES });
    }

    async delete(id) {
        return await College.destroy({ where: { college_id: id } });
    }

    async massDelete(ids) {
        const { sequelize } = require('../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await College.destroy({ where: { college_id: ids }, transaction });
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

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'college_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'college_id',      value: filters.college_id || filters.id },
            { type: 'multiselect',  column: 'name',            value: filters.college_name || filters.name },
            { type: 'multiselect',  column: 'is_active',       value: filters.is_active || filters.status, cast: 'int' },
            { type: 'multiselect',  column: 'university_id',   value: filters.university_id,   cast: 'int' },
            { type: 'multiselect',  column: 'district_id',     value: filters.district_id,     cast: 'int' },
            { type: 'multiselect',  column: 'college_type_id', value: filters.college_type_id, cast: 'int' },
        ]);

        const ALLOWED_SORT_FIELDS = [
            'college_id', 'college_name', 'name', 'is_active',
            'university_id', 'district_id', 'college_type_id',
            'created_at', 'update_at'
        ];
        const ALLOWED_SORT_DIRS = ['ASC', 'DESC'];

        const sortByField = sort_by === 'college_name' ? 'name' : sort_by;
        const orderBy  = ALLOWED_SORT_FIELDS.includes(sortByField) ? sortByField : 'college_id';
        const orderDir = ALLOWED_SORT_DIRS.includes((sort_dir || '').toUpperCase()) ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await College.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]],
            include: COLLEGE_INCLUDES,
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id              = raw.college_id;
            raw.college_name    = raw.name;
            raw.university_name = raw.university?.university_name ?? null;
            raw.district_name   = raw.district?.district_name     ?? null;
            raw.type_name       = raw.collegeType?.type_name       ?? null;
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

module.exports = new CollegeService();
