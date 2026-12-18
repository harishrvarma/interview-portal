'use strict';

const { CollegeCourse } = require('../../models');
const coreService = require('../core');
const { ValidationError } = require('../../utils/errors');
const { Op } = require('sequelize');

class CollegeCourseService {
    async create(data) {
        const existing = await CollegeCourse.findOne({ where: { course_code: data.course_code } });
        if (existing) {
            throw new ValidationError('Course with this course code already exists.');
        }
        return await CollegeCourse.create(data);
    }

    async update(id, data) {
        if (data.course_code) {
            const existing = await CollegeCourse.findOne({
                where: {
                    course_code: data.course_code,
                    course_id: { [Op.ne]: id }
                }
            });
            if (existing) {
                throw new ValidationError('Course with this course code already exists.');
            }
        }
        return await CollegeCourse.update(data, { where: { course_id: id } });
    }

    async getById(id) {
        return await CollegeCourse.findByPk(id);
    }

    async delete(id) {
        return await CollegeCourse.destroy({ where: { course_id: id } });
    }

    async massDelete(ids) {
        const { sequelize } = require('../../models');
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await CollegeCourse.destroy({ where: { course_id: ids }, transaction });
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

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'course_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'course_id',       value: filters.course_id || filters.id },
            { type: 'multiselect',  column: 'course_code',     value: filters.course_code },
            { type: 'multiselect',  column: 'display_label',   value: filters.course_name || filters.display_label },
            { type: 'multiselect',  column: 'is_postgraduate', value: filters.is_postgraduate, cast: 'int' },
            { type: 'multiselect',  column: 'is_active',       value: filters.is_active || filters.status, cast: 'int' }
        ]);

        const ALLOWED_SORT_FIELDS = ['course_id', 'course_code', 'course_name', 'display_label', 'is_postgraduate', 'is_active', 'created_at', 'updated_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const sortByField = sort_by === 'course_name' ? 'display_label' : sort_by;
        const orderBy  = ALLOWED_SORT_FIELDS.includes(sortByField)               ? sortByField               : 'course_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase())  ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await CollegeCourse.findAndCountAll({
            where,
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(row => {
            const raw = row.toJSON();
            raw.id = raw.course_id;
            raw.course_name = raw.display_label;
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

module.exports = new CollegeCourseService();
