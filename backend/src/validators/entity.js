const Joi = require('joi');

const createEntitySchema = Joi.object({
    entity_code: Joi.string()
        .pattern(/^[a-z0-9_]+$/)
        .min(2)
        .max(100)
        .required()
        .messages({
            'string.pattern.base': 'Entity code must contain only lowercase letters, numbers or underscores.',
            'string.min': 'Entity code must be at least 2 characters.',
        }),
    entity_name: Joi.string().min(2).max(150).required(),
    default_sort_field: Joi.string().max(100).optional().allow('', null),
    default_sort_direction: Joi.string().valid('ASC', 'DESC').optional().allow('', null),
    status: Joi.number().integer().valid(0, 1).default(1),
});

const updateEntitySchema = Joi.object({
    entity_code: Joi.string()
        .pattern(/^[a-z0-9_]+$/)
        .min(2)
        .max(100)
        .optional()
        .messages({
            'string.pattern.base': 'Entity code must contain only lowercase letters, numbers or underscores.',
        }),
    entity_name: Joi.string().min(2).max(150).optional(),
    default_sort_field: Joi.string().max(100).optional().allow('', null),
    default_sort_direction: Joi.string().valid('ASC', 'DESC').optional().allow('', null),
    status: Joi.number().integer().valid(0, 1).optional(),
});

const listEntitySchema = Joi.object({
    entity_code:            Joi.string().optional().allow('', null),
    entity_name:            Joi.string().optional().allow('', null),
    default_sort_field:     Joi.string().optional().allow('', null),
    default_sort_direction: Joi.string().valid('ASC', 'DESC').optional().allow('', null),
    status:                 Joi.alternatives().try(
        Joi.number().integer().valid(0, 1),
        Joi.array().items(Joi.number().integer().valid(0, 1))
    ).optional().allow(null),
});

module.exports = { createEntitySchema, updateEntitySchema, listEntitySchema };
