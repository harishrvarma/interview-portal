'use strict';

const { CollegeCourseBranchMap, College, CollegeCourse, CollegeCourseBranch, sequelize } = require('../../../../models');
const coreService = require('../../../core');
const Helper = require('../../../../helpers/data');
const { ValidationError } = require('../../../../utils/errors');
const { Op } = require('sequelize');

class CollegeCourseBranchMapService {
    async getCollegeOptions() {
        const colleges = await College.findAll({
            where: { is_active: 1 },
            attributes: ['college_id', 'name'],
            order: [['name', 'ASC']]
        });
        return colleges.map(c => ({ value: String(c.college_id), label: c.name }));
    }

    async getCourseOptions() {
        const courses = await CollegeCourse.findAll({
            where: { is_active: 1 },
            attributes: ['course_id', 'display_label'],
            order: [['display_label', 'ASC']]
        });
        return courses.map(c => ({ value: String(c.course_id), label: c.display_label }));
    }

    async getBranchOptions() {
        const branches = await CollegeCourseBranch.findAll({
            where: { is_active: 1 },
            attributes: ['branch_id', 'display_label'],
            order: [['display_label', 'ASC']]
        });
        return branches.map(b => ({ value: String(b.branch_id), label: b.display_label }));
    }

    async getMappedRelations(collegeId, courseId = null) {
        if (!collegeId) {
            return { mappedCourseIds: [], mappedBranchIds: [] };
        }

        if (courseId) {
            const maps = await CollegeCourseBranchMap.findAll({
                where: {
                    college_id: collegeId,
                    course_id: courseId,
                    is_active: 1
                },
                attributes: ['branch_id']
            });
            const mappedBranchIds = [...new Set(maps.map(m => m.branch_id))];
            return { mappedBranchIds };
        } else {
            const maps = await CollegeCourseBranchMap.findAll({
                where: {
                    college_id: collegeId,
                    is_active: 1
                },
                attributes: ['course_id']
            });
            const mappedCourseIds = [...new Set(maps.map(m => m.course_id))];
            return { mappedCourseIds };
        }
    }

    async checkDuplicate(collegeId, courseId, branchId, excludeMapId = null) {
        const whereClause = {
            college_id: collegeId,
            course_id: courseId,
            branch_id: branchId
        };
        if (excludeMapId) {
            whereClause.branch_map_id = { [Op.ne]: excludeMapId };
        }

        const existing = await CollegeCourseBranchMap.findOne({ where: whereClause });
        if (existing) {
            throw new ValidationError('This College, Course, and Branch mapping already exists.');
        }
    }

    async getById(id) {
        return await CollegeCourseBranchMap.findByPk(id, {
            include: [
                { model: College, as: 'college', attributes: ['college_id', 'name'] },
                { model: CollegeCourse, as: 'course', attributes: ['course_id', 'display_label'] },
                { model: CollegeCourseBranch, as: 'branch', attributes: ['branch_id', 'display_label'] }
            ]
        });
    }

    async syncMappings(collegeId, courseId, targetBranchIds) {
        const existingMappings = await CollegeCourseBranchMap.findAll({
            where: {
                college_id: collegeId,
                course_id: courseId
            }
        });

        const existingBranchIds = existingMappings.map(m => m.branch_id);

        const newBranchIds = targetBranchIds.filter(bid => !existingBranchIds.includes(bid));
        const removeBranchIds = existingBranchIds.filter(bid => !targetBranchIds.includes(bid));

        const transaction = await sequelize.transaction();
        try {
            // Add new branch mappings
            for (const bid of newBranchIds) {
                await CollegeCourseBranchMap.create({
                    college_id: collegeId,
                    course_id: courseId,
                    branch_id: bid,
                    is_active: 1
                }, { transaction });
            }

            // Remove unselected branch mappings
            if (removeBranchIds.length > 0) {
                await CollegeCourseBranchMap.destroy({
                    where: {
                        college_id: collegeId,
                        course_id: courseId,
                        branch_id: removeBranchIds
                    }
                }, { transaction });
            }

            await transaction.commit();
            return true;
        } catch (err) {
            await transaction.rollback();
            throw err;
        }
    }

    async create(data) {
        if (data.branch_ids && Array.isArray(data.branch_ids)) {
            return await this.syncMappings(data.college_id, data.course_id, data.branch_ids);
        } else {
            await this.checkDuplicate(data.college_id, data.course_id, data.branch_id);
            return await CollegeCourseBranchMap.create(data);
        }
    }

    async update(id, data) {
        if (data.branch_ids && Array.isArray(data.branch_ids)) {
            const originalMapping = await CollegeCourseBranchMap.findByPk(id);
            if (!originalMapping) {
                throw new ValidationError('Mapping not found.');
            }
            return await this.syncMappings(originalMapping.college_id, originalMapping.course_id, data.branch_ids);
        } else {
            await this.checkDuplicate(data.college_id, data.course_id, data.branch_id, id);
            return await CollegeCourseBranchMap.update(data, { where: { branch_map_id: id } });
        }
    }

    async delete(id) {
        return await CollegeCourseBranchMap.destroy({ where: { branch_map_id: id } });
    }

    async massDelete(ids) {
        const transaction = await sequelize.transaction();
        try {
            const deletedCount = await CollegeCourseBranchMap.destroy({ where: { branch_map_id: ids }, transaction });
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

    async get({ filters = {}, page = 1, limit = 10, sort_by = 'branch_map_id', sort_dir = 'DESC' }) {
        const where = {};

        coreService.applyFilters(where, [
            { type: 'number_range', column: 'branch_map_id', value: filters.branch_map_id || filters.id },
            { type: 'multiselect',  column: 'college_id',    value: filters.college_id, cast: 'int' },
            { type: 'multiselect',  column: 'course_id',     value: filters.course_id, cast: 'int' },
            { type: 'multiselect',  column: 'branch_id',     value: filters.branch_id, cast: 'int' }
        ]);

        const ALLOWED_SORT_FIELDS = ['branch_map_id', 'college_id', 'course_id', 'branch_id', 'created_at'];
        const ALLOWED_SORT_DIRS   = ['ASC', 'DESC'];

        const orderBy  = ALLOWED_SORT_FIELDS.includes(sort_by)               ? sort_by               : 'branch_map_id';
        const orderDir = ALLOWED_SORT_DIRS.includes(sort_dir.toUpperCase())  ? sort_dir.toUpperCase() : 'DESC';

        const offset = (page - 1) * limit;

        const { rows, count } = await CollegeCourseBranchMap.findAndCountAll({
            where,
            distinct: true,
            include: [
                { model: College, as: 'college', attributes: ['college_id', 'name'] },
                { model: CollegeCourse, as: 'course', attributes: ['course_id', 'display_label'] },
                { model: CollegeCourseBranch, as: 'branch', attributes: ['branch_id', 'display_label'] }
            ],
            limit,
            offset,
            order: [[orderBy, orderDir]]
        });

        const formattedRows = rows.map(r => {
            const raw = r.toJSON();
            raw.id = raw.branch_map_id;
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

    async getMappedCollegeOptions() {
        const uniqueColleges = await CollegeCourseBranchMap.findAll({
            where: { is_active: 1 },
            include: [{
                model: College,
                as: 'college',
                where: { is_active: 1 },
                attributes: ['college_id', 'name']
            }]
        });

        const seenCollegeIds = new Set();
        const collegeOptions = [];
        for (const item of uniqueColleges) {
            if (item.college && !seenCollegeIds.has(item.college.college_id)) {
                seenCollegeIds.add(item.college.college_id);
                collegeOptions.push({
                    value: String(item.college.college_id),
                    label: item.college.name
                });
            }
        }
        collegeOptions.sort((a, b) => a.label.localeCompare(b.label));
        return collegeOptions;
    }

    async getMappedRelationsOptions(collegeIds, courseIds = null) {
        if (!Array.isArray(collegeIds) || collegeIds.length === 0) {
            return { courses: [], branches: [] };
        }

        if (courseIds && Array.isArray(courseIds) && courseIds.length > 0) {
            const maps = await CollegeCourseBranchMap.findAll({
                where: {
                    college_id: { [Op.in]: collegeIds },
                    course_id: { [Op.in]: courseIds },
                    is_active: 1
                },
                include: [{
                    model: CollegeCourseBranch,
                    as: 'branch',
                    where: { is_active: 1 },
                    attributes: ['branch_id', 'display_label']
                }]
            });
            const seenBranchIds = new Set();
            const branchOptions = [];
            for (const item of maps) {
                if (item.branch && !seenBranchIds.has(item.branch.branch_id)) {
                    seenBranchIds.add(item.branch.branch_id);
                    branchOptions.push({ value: String(item.branch.branch_id), label: item.branch.display_label });
                }
            }
            branchOptions.sort((a, b) => a.label.localeCompare(b.label));
            return { branches: branchOptions };
        } else {
            const maps = await CollegeCourseBranchMap.findAll({
                where: {
                    college_id: { [Op.in]: collegeIds },
                    is_active: 1
                },
                include: [{
                    model: CollegeCourse,
                    as: 'course',
                    where: { is_active: 1 },
                    attributes: ['course_id', 'display_label']
                }]
            });
            const seenCourseIds = new Set();
            const courseOptions = [];
            for (const item of maps) {
                if (item.course && !seenCourseIds.has(item.course.course_id)) {
                    seenCourseIds.add(item.course.course_id);
                    courseOptions.push({ value: String(item.course.course_id), label: item.course.display_label });
                }
            }
            courseOptions.sort((a, b) => a.label.localeCompare(b.label));
            return { courses: courseOptions };
        }
    }
}

module.exports = new CollegeCourseBranchMapService();
