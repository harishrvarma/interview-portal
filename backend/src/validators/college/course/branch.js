const Joi = require('joi');

const createBranchSchema = Joi.object({
    branch_code: Joi.string().max(20).required(),
    display_label: Joi.string().max(100).required(),
    is_core_tech: Joi.number().integer().valid(0, 1).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
});

const updateBranchSchema = Joi.object({
    branch_code: Joi.string().max(20).optional(),
    display_label: Joi.string().max(100).optional(),
    is_core_tech: Joi.number().integer().valid(0, 1).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
    status: Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createBranchSchema, updateBranchSchema };
