'use strict';

const Joi = require('joi');

const fieldOptionSchema = Joi.object({
    option_id:    Joi.number().integer().optional().allow(null),
    option_label: Joi.string().min(1).max(255).required(),
    option_value: Joi.string().min(1).max(255).required(),
    position:   Joi.number().min(0).precision(2).default(0.00),
});

const fieldSchema = Joi.object({
    field_id:         Joi.number().integer().optional().allow(null),
    massaction_id:    Joi.number().integer().optional().allow(null),
    parent_field_id:  Joi.number().integer().optional().allow(null),
    parent_option_id: Joi.number().integer().optional().allow(null),
    field_name:       Joi.string().min(1).max(100).required(),
    label:            Joi.string().min(1).max(255).required(),
    field_type:       Joi.string().valid('text', 'select', 'multiselect').required(),
    placeholder:      Joi.string().max(255).optional().allow('', null),
    is_required:      Joi.number().integer().valid(0, 1).default(0),
    source_type:      Joi.string().valid('static', 'api').optional().allow(null),
    option_api:       Joi.string().max(255).optional().allow('', null),
    position:       Joi.number().min(0).precision(2).default(0.00),
    options:          Joi.array().items(fieldOptionSchema).optional().allow(null),
});

// on_success_config can be a JSON string (from textarea) or object or null
const onSuccessConfigSchema = Joi.alternatives()
    .try(Joi.object(), Joi.string())
    .optional()
    .allow(null, '');

const createEntityMassactionSchema = Joi.object({
    entity_id:         Joi.number().integer().positive().required()
                           .messages({ 'any.required': 'Entity is required.' }),
    action_code:       Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(100).required()
                           .messages({
                               'string.pattern.base': 'Action code must contain only lowercase letters, numbers or underscores.',
                               'string.min':          'Action code must be at least 2 characters.',
                               'any.required':        'Action code is required.',
                           }),
    label:             Joi.string().min(2).max(255).required()
                           .messages({ 'any.required': 'Label is required.' }),
    api_endpoint:      Joi.string().min(1).max(255).required()
                           .messages({ 'any.required': 'API endpoint is required.' }),
    method:            Joi.string().valid('POST', 'PUT', 'PATCH', 'DELETE').default('POST'),
    selection_type:    Joi.string().valid('multiple', 'single', 'none').default('multiple'),
    on_success:        Joi.string().valid('refresh_grid', 'redirect', 'modal', 'none').default('refresh_grid'),
    on_success_config: onSuccessConfigSchema,
    position:        Joi.number().min(0).precision(2).default(0.00),
    is_active:         Joi.number().integer().valid(0, 1).default(1),
    fields:            Joi.array().items(fieldSchema).optional(),
});

const updateEntityMassactionSchema = Joi.object({
    entity_id:         Joi.number().integer().positive().optional(),
    action_code:       Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(100).optional()
                           .messages({ 'string.pattern.base': 'Action code must contain only lowercase letters, numbers or underscores.' }),
    label:             Joi.string().min(2).max(255).optional(),
    api_endpoint:      Joi.string().min(1).max(255).optional(),
    method:            Joi.string().valid('POST', 'PUT', 'PATCH', 'DELETE').optional(),
    selection_type:    Joi.string().valid('multiple', 'single', 'none').optional(),
    on_success:        Joi.string().valid('refresh_grid', 'redirect', 'modal', 'none').optional(),
    on_success_config: onSuccessConfigSchema,
    position:        Joi.number().min(0).precision(2).optional(),
    is_active:         Joi.number().integer().valid(0, 1).optional(),
    fields:            Joi.array().items(fieldSchema).optional(),
});

const listEntityMassactionSchema = Joi.object({
    entity_id:      Joi.alternatives().try(Joi.number().integer().positive(), Joi.array().items(Joi.number().integer().positive())).optional().allow(null),
    action_code:    Joi.string().optional().allow('', null),
    label:          Joi.string().optional().allow('', null),
    api_endpoint:   Joi.string().optional().allow('', null),
    method:         Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())).optional().allow(null),
    selection_type: Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())).optional().allow(null),
    on_success:     Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())).optional().allow(null),
    is_active:      Joi.alternatives().try(Joi.number().integer().valid(0, 1), Joi.array().items(Joi.number().integer().valid(0, 1))).optional().allow(null),
});

module.exports = { createEntityMassactionSchema, updateEntityMassactionSchema, listEntityMassactionSchema };
