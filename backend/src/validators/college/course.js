const Joi = require('joi');

const createCourseSchema = Joi.object({
    course_code: Joi.string().max(20).required(),
    display_label: Joi.string().max(50).required(),
    is_postgraduate: Joi.number().integer().valid(0, 1).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
});

const updateCourseSchema = Joi.object({
    course_code: Joi.string().max(20).optional(),
    display_label: Joi.string().max(50).optional(),
    is_postgraduate: Joi.number().integer().valid(0, 1).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
    status: Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createCourseSchema, updateCourseSchema };
