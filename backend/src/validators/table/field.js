const Joi = require('joi');

const createTableFieldSchema = Joi.object({
    table_name: Joi.string().max(100).optional().allow(null, ''),
    field_name: Joi.string()
        .pattern(/^[a-z0-9_]+$/)
        .min(2)
        .max(100)
        .optional()
        .allow(null, '')
        .messages({
            'string.pattern.base': 'Field name must contain only lowercase letters, numbers or underscores.',
            'string.min': 'Field name must be at least 2 characters.',
        }),
    field_label: Joi.string().min(2).max(150).required()
        .messages({ 'any.required': 'Field label is required.' }),
    data_type: Joi.string().valid('ENUM', 'BOOLEAN', 'STRING').required()
        .messages({ 'any.required': 'Data type is required.' }),
    is_configurable: Joi.number().integer().valid(0, 1).default(1),
    is_active: Joi.number().integer().valid(0, 1).default(1),
    ref_code: Joi.string().max(100).required()
        .messages({ 'any.required': 'Reference code is required.' }),
    options: Joi.array().items(
        Joi.object({
            field_option_id: Joi.any().optional().allow(null, ''),
            option_label: Joi.string().max(100).required().messages({ 'any.required': 'Option label is required.' }),
            option_value: Joi.string().max(100).required().messages({ 'any.required': 'Option value is required.' }),
            position: Joi.number().precision(2).optional().allow(null, ''),
            is_default: Joi.number().integer().valid(0, 1).default(0),
            is_active: Joi.number().integer().valid(0, 1).default(1),
            metadata_json: Joi.any().optional().allow(null, ''),
        })
    ).optional().default([]),
});

const updateTableFieldSchema = Joi.object({
    table_name: Joi.string().max(100).optional().allow(null, ''),
    field_name: Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(100).optional().allow(null, '')
        .messages({ 'string.pattern.base': 'Field name must contain only lowercase letters, numbers or underscores.' }),
    field_label: Joi.string().min(2).max(150).optional(),
    data_type: Joi.string().valid('ENUM', 'BOOLEAN', 'STRING').optional(),
    is_configurable: Joi.number().integer().valid(0, 1).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
    ref_code: Joi.string().max(100).optional().allow(null, ''),
    options: Joi.array().items(
        Joi.object({
            field_option_id: Joi.any().optional().allow(null, ''),
            option_label: Joi.string().max(100).required().messages({ 'any.required': 'Option label is required.' }),
            option_value: Joi.string().max(100).required().messages({ 'any.required': 'Option value is required.' }),
            position: Joi.number().precision(2).optional().allow(null, ''),
            is_default: Joi.number().integer().valid(0, 1).default(0),
            is_active: Joi.number().integer().valid(0, 1).default(1),
            metadata_json: Joi.any().optional().allow(null, ''),
        })
    ).optional(),
});

module.exports = { createTableFieldSchema, updateTableFieldSchema };
