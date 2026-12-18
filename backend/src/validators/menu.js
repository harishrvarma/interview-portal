const Joi = require('joi');

const createMenuSchema = Joi.object({
    parent_id: Joi.number().integer().allow(null, '').optional(),
    title: Joi.string().max(100).required(),
    menu_type: Joi.string().valid('FOLDER', 'LINK').required(),
    route_path: Joi.string().max(255).allow(null, '').optional(),
    icon_class: Joi.string().max(100).allow(null, '').optional(),
    position: Joi.number().precision(2).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
});

const updateMenuSchema = Joi.object({
    parent_id: Joi.number().integer().allow(null, '').optional(),
    title: Joi.string().max(100).optional(),
    menu_type: Joi.string().valid('FOLDER', 'LINK').optional(),
    route_path: Joi.string().max(255).allow(null, '').optional(),
    icon_class: Joi.string().max(100).allow(null, '').optional(),
    position: Joi.number().precision(2).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createMenuSchema, updateMenuSchema };
