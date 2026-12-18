'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    paper_timeframe_code:      Joi.string().valid('FUTURE', 'CURRENT', 'PAST').max(30).required(),
    candidate_paper_status_id: Joi.number().integer().required(),
    allow_entry:               Joi.number().integer().valid(0, 1).optional(),
    can_modify_answers:        Joi.number().integer().valid(0, 1).optional(),
    ui_severity_code:          Joi.string().valid('info', 'success', 'warning', 'error').optional(),
    display_title:             Joi.string().max(255).required(),
    display_sub_message:       Joi.string().required(),
    bgcolor:                   Joi.string().max(20).allow('', null).optional(),
    description:               Joi.string().allow('', null).optional(),
    is_active:                 Joi.number().integer().valid(0, 1).optional()
});

const updateSchema = Joi.object({
    paper_timeframe_code:      Joi.string().valid('FUTURE', 'CURRENT', 'PAST').max(30).optional(),
    candidate_paper_status_id: Joi.number().integer().optional(),
    allow_entry:               Joi.number().integer().valid(0, 1).optional(),
    can_modify_answers:        Joi.number().integer().valid(0, 1).optional(),
    ui_severity_code:          Joi.string().valid('info', 'success', 'warning', 'error').optional(),
    display_title:             Joi.string().max(255).optional(),
    display_sub_message:       Joi.string().optional(),
    bgcolor:                   Joi.string().max(20).allow('', null).optional(),
    description:               Joi.string().allow('', null).optional(),
    is_active:                 Joi.number().integer().valid(0, 1).optional()
});

module.exports = { createSchema, updateSchema };
