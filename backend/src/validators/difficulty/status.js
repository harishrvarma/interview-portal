'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    code:             Joi.string().max(50).required(),
    display_label:    Joi.string().max(100).required(),
    position:         Joi.number().integer().optional().allow(null),
    bgcolor:          Joi.string().max(30).optional().allow('', null),
    description:      Joi.string().max(255).optional().allow('', null),
    default_marks:    Joi.number().integer().optional().allow(null),
    default_time:     Joi.number().optional().allow(null)
});

const updateSchema = Joi.object({
    code:             Joi.string().max(50).optional(),
    display_label:    Joi.string().max(100).optional(),
    position:         Joi.number().integer().optional().allow(null),
    bgcolor:          Joi.string().max(30).optional().allow('', null),
    description:      Joi.string().max(255).optional().allow('', null),
    default_marks:    Joi.number().integer().optional().allow(null),
    default_time:     Joi.number().optional().allow(null)
});

module.exports = { createSchema, updateSchema };
