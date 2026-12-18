const Joi = require('joi');

const createDistrictSchema = Joi.object({
    district_name: Joi.string().max(100).required(),
});

const updateDistrictSchema = Joi.object({
    district_name: Joi.string().max(100).optional(),
});

module.exports = { createDistrictSchema, updateDistrictSchema };
