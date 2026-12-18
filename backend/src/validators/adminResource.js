const Joi = require('joi');

const createAdminResourceSchema = Joi.object({
    parent_resource_id: Joi.number().integer().allow(null, '').optional(),
    name: Joi.string().max(100).required(),
    method: Joi.string().max(10).allow(null, '').optional(),
    route: Joi.string().max(255).allow(null, '').optional(),
    position: Joi.number().precision(2).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
});

const updateAdminResourceSchema = Joi.object({
    parent_resource_id: Joi.number().integer().allow(null, '').optional(),
    name: Joi.string().max(100).optional(),
    method: Joi.string().max(10).allow(null, '').optional(),
    route: Joi.string().max(255).allow(null, '').optional(),
    position: Joi.number().precision(2).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createAdminResourceSchema, updateAdminResourceSchema };
