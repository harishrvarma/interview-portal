'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    status_code:    Joi.string().max(30).required(),
    display_label:  Joi.string().max(50).required(),
    allow_exam_entry: Joi.number().integer().valid(0, 1).optional(),
    position:       Joi.number().optional(),
    next_status_ids:  Joi.array().items(Joi.number().integer()).allow(null).optional(),
    bgcolor:          Joi.string().max(30).allow(null, '').optional(),
    description:      Joi.string().max(255).allow(null, '').optional(),
    is_editable:      Joi.number().integer().valid(0, 1).optional(),
    is_selectable:    Joi.number().integer().valid(0, 1).optional(),
    is_deletable:     Joi.number().integer().valid(0, 1).optional(),
});

const updateSchema = Joi.object({
    status_code:    Joi.string().max(30).optional(),
    display_label:  Joi.string().max(50).optional(),
    allow_exam_entry: Joi.number().integer().valid(0, 1).optional(),
    position:       Joi.number().optional(),
    next_status_ids:  Joi.array().items(Joi.number().integer()).allow(null).optional(),
    bgcolor:          Joi.string().max(30).allow(null, '').optional(),
    description:      Joi.string().max(255).allow(null, '').optional(),
    is_editable:      Joi.number().integer().valid(0, 1).optional(),
    is_selectable:    Joi.number().integer().valid(0, 1).optional(),
    is_deletable:     Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createSchema, updateSchema };
