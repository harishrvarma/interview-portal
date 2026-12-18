const Joi = require('joi');

const createAdminRoleSchema = Joi.object({
    name: Joi.string().max(100).required(),
    description: Joi.string().allow('', null).optional(),
});

const updateAdminRoleSchema = Joi.object({
    name: Joi.string().max(100).optional(),
    description: Joi.string().allow('', null).optional(),
});

module.exports = { createAdminRoleSchema, updateAdminRoleSchema };
