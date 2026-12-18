'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    violation_code: Joi.string().max(100).required(),
    violation_name: Joi.string().max(255).required(),
    description:    Joi.string().allow(null, '').optional(),
    is_active:      Joi.number().integer().valid(0, 1).optional(),
    service_ids:    Joi.array().items(Joi.number().integer().min(0)).optional(),
});

const updateSchema = Joi.object({
    violation_code: Joi.string().max(100).optional(),
    violation_name: Joi.string().max(255).optional(),
    description:    Joi.string().allow(null, '').optional(),
    is_active:      Joi.number().integer().valid(0, 1).optional(),
    service_ids:    Joi.array().items(Joi.number().integer().min(0)).optional(),
});

module.exports = { createSchema, updateSchema };
