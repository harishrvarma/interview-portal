const Joi = require('joi');

const createConfigSchema = Joi.object({
    parent_id: Joi.number().integer().allow(null, '').optional(),
    config_key: Joi.string().max(100).required(),
    label: Joi.string().max(255).required(),
    value: Joi.string().allow(null, '').optional(),
    config_type: Joi.string().valid('FOLDER', 'LINK', 'SECTION').required(),
    icon: Joi.string().max(100).allow(null, '').optional(),
    description: Joi.string().allow(null, '').optional(),
    position: Joi.number().precision(2).optional()
});

const updateConfigSchema = Joi.object({
    parent_id: Joi.number().integer().allow(null, '').optional(),
    config_key: Joi.string().max(100).optional(),
    label: Joi.string().max(255).optional(),
    value: Joi.string().allow(null, '').optional(),
    config_type: Joi.string().valid('FOLDER', 'LINK', 'SECTION').optional(),
    icon: Joi.string().max(100).allow(null, '').optional(),
    description: Joi.string().allow(null, '').optional(),
    position: Joi.number().precision(2).optional()
});

module.exports = { createConfigSchema, updateConfigSchema };
