const Joi = require('joi');

const createEntityColumnSchema = Joi.object({
    entity_id: Joi.number().integer().positive().required()
        .messages({ 'any.required': 'Entity is required.' }),
    code: Joi.string()
        .pattern(/^[a-z0-9_]+$/)
        .min(2)
        .max(100)
        .required()
        .messages({
            'string.pattern.base': 'Column code must contain only lowercase letters, numbers or underscores.',
            'string.min': 'Column code must be at least 2 characters.',
            'any.required': 'Column code is required.',
        }),
    name: Joi.string().min(2).max(150).required()
        .messages({ 'any.required': 'Column name is required.' }),
    filter_component: Joi.string().max(100).optional().allow('', null),
    description:      Joi.string().max(500).optional().allow('', null),
    group_id:         Joi.number().integer().positive().optional().allow(null),
    position:       Joi.number().min(0).precision(2).default(0.00),
    is_default_checked: Joi.number().integer().valid(0, 1).default(1),
    is_enabled:         Joi.number().integer().valid(0, 1).default(1),
    is_static:          Joi.number().integer().valid(0, 1).default(1),
    is_sortable:        Joi.number().integer().valid(0, 1).default(1),
    is_filtrable:       Joi.number().integer().valid(0, 1).default(1),
    alignment:          Joi.string().valid('Left', 'Right', 'Center').default('Left'),
    ref_code:           Joi.string().max(100).optional().allow('', null),
    column_width:       Joi.number().integer().min(0).optional().allow(null),
});

const updateEntityColumnSchema = Joi.object({
    entity_id:          Joi.number().integer().positive().optional(),
    code:               Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(100).optional()
                            .messages({ 'string.pattern.base': 'Column code must contain only lowercase letters, numbers or underscores.' }),
    name:               Joi.string().min(2).max(150).optional(),
    filter_component:   Joi.string().max(100).optional().allow('', null),
    description:        Joi.string().max(500).optional().allow('', null),
    group_id:           Joi.number().integer().positive().optional().allow(null),
    position:         Joi.number().min(0).precision(2).optional(),
    is_default_checked: Joi.number().integer().valid(0, 1).optional(),
    is_enabled:         Joi.number().integer().valid(0, 1).optional(),
    is_static:          Joi.number().integer().valid(0, 1).optional(),
    is_sortable:        Joi.number().integer().valid(0, 1).optional(),
    is_filtrable:       Joi.number().integer().valid(0, 1).optional(),
    alignment:          Joi.string().valid('Left', 'Right', 'Center').optional(),
    ref_code:           Joi.string().max(100).optional().allow('', null),
    column_width:       Joi.number().integer().min(0).optional().allow(null),
});

const listEntityColumnSchema = Joi.object({
    code:               Joi.string().optional().allow('', null),
    name:               Joi.string().optional().allow('', null),
    filter_component:   Joi.string().optional().allow('', null),
    description:        Joi.string().optional().allow('', null),
    group_id:           Joi.alternatives().try(
        Joi.number().integer().positive(),
        Joi.array().items(Joi.number().integer().positive())
    ).optional().allow(null),
    is_default_checked: Joi.alternatives().try(
        Joi.number().integer().valid(0, 1),
        Joi.array().items(Joi.number().integer().valid(0, 1))
    ).optional().allow(null),
    is_enabled: Joi.alternatives().try(
        Joi.number().integer().valid(0, 1),
        Joi.array().items(Joi.number().integer().valid(0, 1))
    ).optional().allow(null),
});

const saveColumnDependencySchema = Joi.object({
    dependencies: Joi.array().items(
        Joi.object({
            child_id: Joi.any().required(),
            parents: Joi.array().items(
                Joi.object({
                    parent_id: Joi.any().required(),
                    optional: Joi.number().integer().valid(0, 1).required()
                })
            ).required()
        })
    ).min(1).required()
});

const updatePositionsSchema = Joi.object({
    entity_id: Joi.string().required().messages({ 'any.required': 'Entity ID is required.' }),
    positions: Joi.array().items(
        Joi.object({
            column_code: Joi.string().required().messages({ 'any.required': 'Column code is required.' }),
            position: Joi.number().min(0).precision(2).required().messages({ 'any.required': 'Position is required.' }),
            name: Joi.string().min(2).max(150).optional().allow('', null),
            alignment: Joi.string().valid('Left', 'Right', 'Center').optional(),
            is_default_checked: Joi.alternatives().try(Joi.number().integer().valid(0, 1), Joi.boolean()).optional(),
            is_enabled:         Joi.alternatives().try(Joi.number().integer().valid(0, 1), Joi.boolean()).optional(),
            is_sortable:        Joi.alternatives().try(Joi.number().integer().valid(0, 1), Joi.boolean()).optional(),
            is_filtrable:       Joi.alternatives().try(Joi.number().integer().valid(0, 1), Joi.boolean()).optional(),
            column_width: Joi.number().integer().min(0).optional().allow(null),
            group_id: Joi.alternatives().try(Joi.string(), Joi.number().integer()).optional().allow(null, ''),
        })
    ).min(1).required().messages({ 'any.required': 'Positions are required.' }),
});

module.exports = {
    createEntityColumnSchema,
    updateEntityColumnSchema,
    listEntityColumnSchema,
    saveColumnDependencySchema,
    updatePositionsSchema,
};
