'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    assessment_status_id: Joi.number().integer().allow(null).optional(),
    assessment_timeframe: Joi.string().valid('FUTURE', 'PRESENT', 'PAST').allow(null).optional(),
    paper_timeframe:      Joi.string().valid('FUTURE', 'PRESENT', 'PAST').allow(null).optional(),
    configured_type:      Joi.string().valid('Proper', 'Misconfigured').allow(null).optional(),
    display_label:        Joi.string().max(100).allow(null, '').optional(),
    description:          Joi.string().max(255).allow(null, '').optional(),
    bgcolor:              Joi.string().max(30).allow(null, '').optional()
});

const updateSchema = Joi.object({
    assessment_status_id: Joi.number().integer().allow(null).optional(),
    assessment_timeframe: Joi.string().valid('FUTURE', 'PRESENT', 'PAST').allow(null).optional(),
    paper_timeframe:      Joi.string().valid('FUTURE', 'PRESENT', 'PAST').allow(null).optional(),
    configured_type:      Joi.string().valid('Proper', 'Misconfigured').allow(null).optional(),
    display_label:        Joi.string().max(100).allow(null, '').optional(),
    description:          Joi.string().max(255).allow(null, '').optional(),
    bgcolor:              Joi.string().max(30).allow(null, '').optional()
});

module.exports = { createSchema, updateSchema };
