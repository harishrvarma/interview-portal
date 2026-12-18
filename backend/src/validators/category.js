const Joi = require('joi');

const createCategorySchema = Joi.object({
    category_name: Joi.string().max(100).required(),
    parent_category_id: Joi.number().integer().allow(null).optional(),
    description: Joi.string().allow('', null).optional(),
    position: Joi.number().precision(2).allow(null).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
});

const updateCategorySchema = Joi.object({
    category_name: Joi.string().max(100).optional(),
    parent_category_id: Joi.number().integer().allow(null).optional(),
    description: Joi.string().allow('', null).optional(),
    position: Joi.number().precision(2).allow(null).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
    status: Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createCategorySchema, updateCategorySchema };
