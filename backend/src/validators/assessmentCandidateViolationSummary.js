'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    candidate_paper_id: Joi.number().integer().required(),
    violation_type_id:  Joi.number().integer().required(),
    total_count:        Joi.number().integer().min(0).optional(),
    first_violation_at: Joi.date().iso().allow(null).optional(),
    last_violation_at:  Joi.date().iso().allow(null).optional(),
});

const updateSchema = Joi.object({
    candidate_paper_id: Joi.number().integer().optional(),
    violation_type_id:  Joi.number().integer().optional(),
    total_count:        Joi.number().integer().min(0).optional(),
    first_violation_at: Joi.date().iso().allow(null).optional(),
    last_violation_at:  Joi.date().iso().allow(null).optional(),
});

module.exports = { createSchema, updateSchema };
