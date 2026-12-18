'use strict';
const { sendResponse } = require('../../../../helpers/response');
const { ValidationError } = require('../../../../utils/errors');
const collegeCourseBranchMapService = require('../../../../services/college/course/branch/collegeCourseBranchMap');
const Helper = require('../../../../helpers/data');

class CollegeCourseBranchMapController {
    async getOptions(req, res, next) {
        try {
            const [collegeOptions, courseOptions, branchOptions] = await Promise.all([
                Helper.getColumnOptions('college_id'),
                Helper.getColumnOptions('course_id'),
                Helper.getColumnOptions('branch_id')
            ]);
            return sendResponse(res, {
                success: true,
                message: 'Options fetched successfully',
                data: { collegeOptions, courseOptions, branchOptions }
            });
        } catch (error) {
            next(error);
        }
    }

    async getMappedRelations(req, res, next) {
        try {
            const { college_id, course_id } = req.query;
            if (!college_id) {
                throw new ValidationError('college_id is required.');
            }
            const data = await collegeCourseBranchMapService.getMappedRelations(
                parseInt(college_id),
                course_id ? parseInt(course_id) : null
            );
            return sendResponse(res, {
                success: true,
                message: 'Mapped relations fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await collegeCourseBranchMapService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'branch_map_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Mappings fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const mapping = await collegeCourseBranchMapService.getById(id);
            if (!mapping) throw new ValidationError('Mapping not found.');
            return sendResponse(res, {
                success: true,
                message: 'Mapping fetched successfully',
                data: mapping
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const data = { ...req.body };
            const mapping = await collegeCourseBranchMapService.create(data);
            return sendResponse(res, {
                success: true,
                message: 'Mapping created successfully.',
                data: mapping,
                statusCode: 201
            });
        } catch (error) {
            next(error);
        }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            const data = { ...req.body };
            await collegeCourseBranchMapService.update(id, data);
            return sendResponse(res, {
                success: true,
                message: 'Mapping updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await collegeCourseBranchMapService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Mapping deleted successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async massDelete(req, res, next) {
        try {
            const { ids } = req.body;
            if (!ids || !Array.isArray(ids) || ids.length === 0) {
                throw new ValidationError('ids array is required.');
            }
            const result = await collegeCourseBranchMapService.massDelete(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.deletedCount} mappings deleted successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CollegeCourseBranchMapController();
