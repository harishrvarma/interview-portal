const Joi = require('joi');

const createFieldSchema = Joi.object({
    config_id: Joi.number().integer().allow(null, '').optional(),
    config_key: Joi.string().max(100).required(),
    label: Joi.string().max(255).required(),
    value: Joi.string().allow(null, '').optional(),
    default_value: Joi.string().allow(null, '').optional(),
    description: Joi.string().allow(null, '').optional(),
    input_type: Joi.string().valid('SELECT', 'MULTISELECT', 'BOOLEAN', 'TEXT', 'TEXTAREA', 'EDITOR').required(),
    is_required: Joi.number().integer().valid(0, 1).optional(),
    position: Joi.number().precision(2).optional(),
    options: Joi.array().items(Joi.object({
        label: Joi.string().max(255).required(),
        value: Joi.string().max(255).required(),
        position: Joi.number().precision(2).optional()
    })).allow(null).optional()
});

const updateFieldSchema = Joi.object({
    config_id: Joi.number().integer().allow(null, '').optional(),
    config_key: Joi.string().max(100).optional(),
    label: Joi.string().max(255).optional(),
    value: Joi.string().allow(null, '').optional(),
    default_value: Joi.string().allow(null, '').optional(),
    description: Joi.string().allow(null, '').optional(),
    input_type: Joi.string().valid('SELECT', 'MULTISELECT', 'BOOLEAN', 'TEXT', 'TEXTAREA', 'EDITOR').optional(),
    is_required: Joi.number().integer().valid(0, 1).optional(),
    position: Joi.number().precision(2).optional(),
    options: Joi.array().items(Joi.object({
        label: Joi.string().max(255).required(),
        value: Joi.string().max(255).required(),
        position: Joi.number().precision(2).optional()
    })).allow(null).optional()
});

module.exports = { createFieldSchema, updateFieldSchema };
