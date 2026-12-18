const Joi = require('joi');

const createCollegeTypeSchema = Joi.object({
    type_name: Joi.string().max(150).required(),
});

const updateCollegeTypeSchema = Joi.object({
    type_name: Joi.string().max(150).optional(),
});

module.exports = { createCollegeTypeSchema, updateCollegeTypeSchema };
