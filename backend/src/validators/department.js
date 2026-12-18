const Joi = require('joi');

const createDepartmentSchema = Joi.object({
    name: Joi.string().max(100).required(),
});

const updateDepartmentSchema = Joi.object({
    name: Joi.string().max(100).optional(),
});

module.exports = { createDepartmentSchema, updateDepartmentSchema };
