'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    service_code: Joi.string().max(100).required(),
    service_name: Joi.string().max(255).required(),
    description:  Joi.string().allow(null, '').optional(),
    is_active:    Joi.number().integer().valid(0, 1).optional(),
});

const updateSchema = Joi.object({
    service_code: Joi.string().max(100).optional(),
    service_name: Joi.string().max(255).optional(),
    description:  Joi.string().allow(null, '').optional(),
    is_active:    Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createSchema, updateSchema };
