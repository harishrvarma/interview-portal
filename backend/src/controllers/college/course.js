'use strict';

const { sendResponse } = require('../../helpers/response');
const { ValidationError } = require('../../utils/errors');
const collegeCourseService = require('../../services/college/course');

class CollegeCourseController {
    async getList(req, res, next) {
        try {
            const { page, limit, sort_by, sort_dir } = req.query;
            const data = await collegeCourseService.get({
                filters: req.body,
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 10,
                sort_by: sort_by || 'course_id',
                sort_dir: sort_dir || 'DESC',
            });
            return sendResponse(res, {
                success: true,
                message: 'Courses fetched successfully',
                data
            });
        } catch (error) {
            next(error);
        }
    }

    async getSingle(req, res, next) {
        try {
            const { id } = req.params;
            const course = await collegeCourseService.getById(id);
            if (!course) throw new ValidationError('Course not found.');
            return sendResponse(res, {
                success: true,
                message: 'Course fetched successfully',
                data: course
            });
        } catch (error) {
            next(error);
        }
    }

    async create(req, res, next) {
        try {
            const data = { ...req.body };
            const course = await collegeCourseService.create(data);
            return sendResponse(res, {
                success: true,
                message: 'Course created successfully.',
                data: course,
                statusCode: 201
            });
        } catch (error) {
            next(error);
        }
    }

    async update(req, res, next) {
        try {
            const { id } = req.params;
            const bodyData = { ...req.body };
            if ('status' in bodyData) {
                bodyData.is_active = bodyData.status;
                delete bodyData.status;
            }
            await collegeCourseService.update(id, bodyData);
            return sendResponse(res, {
                success: true,
                message: 'Course updated successfully.'
            });
        } catch (error) {
            next(error);
        }
    }

    async delete(req, res, next) {
        try {
            const { id } = req.params;
            await collegeCourseService.delete(id);
            return sendResponse(res, {
                success: true,
                message: 'Course deleted successfully.'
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
            const result = await collegeCourseService.massDelete(ids);
            return sendResponse(res, {
                success: true,
                message: `${result.deletedCount} courses deleted successfully.`,
                data: result
            });
        } catch (error) {
            next(error);
        }
    }
}

module.exports = new CollegeCourseController();
