const Joi = require('joi');

const createDesignationSchema = Joi.object({
    name: Joi.string().max(100).required(),
    is_technical: Joi.number().integer().valid(0, 1).optional(),
});

const updateDesignationSchema = Joi.object({
    name: Joi.string().max(100).optional(),
    is_technical: Joi.number().integer().valid(0, 1).optional(),
    status: Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createDesignationSchema, updateDesignationSchema };
