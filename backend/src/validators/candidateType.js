'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    candidate_type_code: Joi.string().max(30).required(),
    candidate_type_name: Joi.string().max(50).required(),
    description:         Joi.string().max(255).optional().allow('', null),
    is_active:           Joi.number().integer().valid(0, 1).optional(),
});

const updateSchema = Joi.object({
    candidate_type_code: Joi.string().max(30).optional(),
    candidate_type_name: Joi.string().max(50).optional(),
    description:         Joi.string().max(255).optional().allow('', null),
    is_active:           Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createSchema, updateSchema };
