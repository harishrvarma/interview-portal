'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    type_code:            Joi.string().max(50).required(),
    type_name:            Joi.string().max(100).required(),
    input_component:      Joi.string().max(100).optional().allow('', null),
    evaluator_engine:     Joi.string().max(100).optional().allow('', null),
    max_options_allowed:  Joi.number().integer().optional().allow(null),
    position:             Joi.number().optional().allow(null),
    status:               Joi.number().valid(1, 2).optional(),
});

const updateSchema = Joi.object({
    type_code:            Joi.string().max(50).optional(),
    type_name:            Joi.string().max(100).optional(),
    input_component:      Joi.string().max(100).optional().allow('', null),
    evaluator_engine:     Joi.string().max(100).optional().allow('', null),
    max_options_allowed:  Joi.number().integer().optional().allow(null),
    position:             Joi.number().optional().allow(null),
    status:               Joi.number().valid(1, 2).optional(),
});

module.exports = { createSchema, updateSchema };
