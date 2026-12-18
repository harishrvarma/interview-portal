'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    assessment_id:         Joi.number().integer().allow(null).optional(),
    violation_type_id:     Joi.number().integer().required(),
    warning_threshold:     Joi.number().integer().min(0).allow(null).optional(),
    lock_threshold:        Joi.number().integer().min(0).allow(null).optional(),
    auto_submit_threshold: Joi.number().integer().min(0).allow(null).optional(),
});

const updateSchema = Joi.object({
    assessment_id:         Joi.number().integer().allow(null).optional(),
    violation_type_id:     Joi.number().integer().optional(),
    warning_threshold:     Joi.number().integer().min(0).allow(null).optional(),
    lock_threshold:        Joi.number().integer().min(0).allow(null).optional(),
    auto_submit_threshold: Joi.number().integer().min(0).allow(null).optional(),
});

module.exports = { createSchema, updateSchema };
