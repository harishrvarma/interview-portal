const Joi = require('joi');

const createUniversitySchema = Joi.object({
    university_name: Joi.string().max(255).required(),
});

const updateUniversitySchema = Joi.object({
    university_name: Joi.string().max(255).optional(),
});

module.exports = { createUniversitySchema, updateUniversitySchema };
