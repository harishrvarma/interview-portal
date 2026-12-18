'use strict';

const { CollegeCourseBranch } = require('../../../models');
const coreService = require('../../core');
const { ValidationError } = require('../../../utils/errors');
const { Op } = require('sequelize');

class CollegeCourseBranchService {
    async create(data) {
        const existing = await CollegeCourseBranch.findOne({ where: { branch_code: data.branch_code } });
        if (existing) {
            throw new ValidationError('Branch with this branch code already exists.');
        }
        return await CollegeCourseBranch.create(data);
    }

    async update(id, data) {
        if (data.branch_code) {
            const existing = await CollegeCourseBranch.findOne({
                where: {
                    branch_code: data.branch_code,
                    branch_id: { [Op.ne]: id }
                }
            });
            if (existing) {
                throw new ValidationError('Branch with this branch code already exists.');
            }
        }
        return await CollegeCourseBranch.update(data, { where: { branch_id: id } });
    }

    async getById(id) {
        return await CollegeCourseBranch.findByPk(id);
    }

    async delete(id) {
        return await CollegeCourseBranch.destroy({ where: { branch_id: id } });
    }

    async massDelete(ids) {
        const { sequelize } = require('../../../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await CollegeCourseBranch.destroy({ where: { branch_id: ids }, transaction });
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

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'branch_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'branch_id',    value: filters.branch_id || filters.id },
            { type: 'text',         column: 'branch_code',  value: filters.branch_code },
            { type: 'multiselect',  column: 'display_label', value: filters.branch_name || filters.display_label },
            { type: 'multiselect',  column: 'is_core_tech',  value: filters.is_core_tech, cast: 'int' },
            { type: 'multiselect',  column: 'is_active',    value: filters.is_active || filters.status, cast: 'int' }
        ]);

        const ALLOWED_SORT_FIELDS = ['branch_id', 'branch_code', 'branch_name', 'display_label', 'is_core_tech', 'is_active', 'created_at', 'updated_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const sortByField = sort_by === 'branch_name' ? 'display_label' : sort_by;
        const orderBy  = ALLOWED_SORT_FIELDS.includes(sortByField)               ? sortByField               : 'branch_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase())  ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await CollegeCourseBranch.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.branch_id;
            raw.branch_name = raw.display_label;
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

module.exports = new CollegeCourseBranchService();
