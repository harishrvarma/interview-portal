const Joi = require('joi');

const tabSchema = Joi.object({
    tab_id:         Joi.number().integer().positive().optional().allow(null),
    tab_code:       Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(100).required()
        .messages({
            'string.pattern.base': 'Tab code must contain only lowercase letters, numbers or underscores.',
            'any.required':        'Tab code is required.',
        }),
    label:          Joi.string().min(1).max(150).required().messages({ 'any.required': 'Tab label is required.' }),
    component_name: Joi.string().max(150).optional().allow('', null),
    position:     Joi.number().min(0).precision(2).default(0.00),
    is_default:     Joi.number().integer().valid(0, 1).default(0),
    is_active:      Joi.number().integer().valid(0, 1).default(1),
});

// ── Create: all fields required ───────────────────────────────────────────────
const createEntityViewSchema = Joi.object({
    entity_id:   Joi.number().integer().positive().required().messages({ 'any.required': 'Entity is required.' }),
    view_code:   Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(100).required()
        .messages({
            'string.pattern.base': 'View code must contain only lowercase letters, numbers or underscores.',
            'any.required':        'View code is required.',
        }),
    label:       Joi.string().min(1).max(150).required().messages({ 'any.required': 'Label is required.' }),
    render_mode: Joi.string().valid('page', 'modal').default('page'),
    position:  Joi.number().min(0).precision(2).default(0.00),
    is_active:   Joi.number().integer().valid(0, 1).default(1),
    tabs:        Joi.array().items(tabSchema).min(1).required()
        .messages({ 'array.min': 'At least one tab is required.', 'any.required': 'Tabs are required.' }),
});

// ── Update — Info tab: entity_view_info fields only, no tabs ─────────────────
const updateEntityViewInfoSchema = Joi.object({
    entity_id:   Joi.number().integer().positive().required().messages({ 'any.required': 'Entity is required.' }),
    view_code:   Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(100).required()
        .messages({
            'string.pattern.base': 'View code must contain only lowercase letters, numbers or underscores.',
            'any.required':        'View code is required.',
        }),
    label:       Joi.string().min(1).max(150).required().messages({ 'any.required': 'Label is required.' }),
    render_mode: Joi.string().valid('page', 'modal').optional(),
    position:  Joi.number().min(0).precision(2).optional(),
    is_active:   Joi.number().integer().valid(0, 1).optional(),
});

// ── Update — Tabs tab: tabs array only, no info fields ───────────────────────
const updateEntityViewTabsSchema = Joi.object({
    tabs: Joi.array().items(tabSchema).min(1).required()
        .messages({ 'array.min': 'At least one tab is required.', 'any.required': 'Tabs are required.' }),
});

// ── Full update (create-style, used when both tabs are submitted together) ────
const updateEntityViewSchema = Joi.object({
    entity_id:   Joi.number().integer().positive().required().messages({ 'any.required': 'Entity is required.' }),
    view_code:   Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(100).required()
        .messages({
            'string.pattern.base': 'View code must contain only lowercase letters, numbers or underscores.',
            'any.required':        'View code is required.',
        }),
    label:       Joi.string().min(1).max(150).required().messages({ 'any.required': 'Label is required.' }),
    render_mode: Joi.string().valid('page', 'modal').optional(),
    position:  Joi.number().min(0).precision(2).optional(),
    is_active:   Joi.number().integer().valid(0, 1).optional(),
    tabs:        Joi.array().items(tabSchema).min(1).required()
        .messages({ 'array.min': 'At least one tab is required.' }),
});

// ── List / filter ─────────────────────────────────────────────────────────────
const listEntityViewSchema = Joi.object({
    entity_id: Joi.alternatives().try(
        Joi.number().integer().positive(),
        Joi.array().items(Joi.number().integer().positive())
    ).optional().allow(null),
    view_code:   Joi.string().optional().allow('', null),
    label:       Joi.string().optional().allow('', null),
    render_mode: Joi.alternatives().try(
        Joi.string().valid('page', 'modal'),
        Joi.array().items(Joi.string().valid('page', 'modal'))
    ).optional().allow(null),
    is_active: Joi.alternatives().try(
        Joi.number().integer().valid(0, 1),
        Joi.array().items(Joi.number().integer().valid(0, 1))
    ).optional().allow(null),
});

module.exports = {
    createEntityViewSchema,
    updateEntityViewSchema,
    updateEntityViewInfoSchema,
    updateEntityViewTabsSchema,
    listEntityViewSchema,
};
