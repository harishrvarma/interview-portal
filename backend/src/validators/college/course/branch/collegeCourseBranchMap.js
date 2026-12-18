const Joi = require('joi');

const createMapSchema = Joi.object({
    college_id: Joi.number().integer().required(),
    course_id: Joi.number().integer().required(),
    branch_id: Joi.number().integer().optional(),
    branch_ids: Joi.array().items(Joi.number().integer()).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
});

const updateMapSchema = Joi.object({
    college_id: Joi.number().integer().optional(),
    course_id: Joi.number().integer().optional(),
    branch_id: Joi.number().integer().optional(),
    branch_ids: Joi.array().items(Joi.number().integer()).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createMapSchema, updateMapSchema };
