const Joi = require('joi');

const createAdminSchema = Joi.object({
    email: Joi.string().email().required(),
    first_name: Joi.string()
        .pattern(/^[A-Za-z]+$/)
        .required()
        .min(2)
        .messages({
            'string.pattern.base': 'First name must contain only letters',
            'string.min': 'First name must be at least 2 characters long'
        }),
    last_name: Joi.string()
        .pattern(/^[A-Za-z]+$/)
        .required()
        .min(2)
        .messages({
            'string.pattern.base': 'Last name must contain only letters',
            'string.min': 'Last name must be at least 2 characters long'
        }),
    password: Joi.string()
        // .min(8)
        // .pattern(/[a-z]/, 'lowercase')
        // .pattern(/[A-Z]/, 'uppercase')
        // .pattern(/[0-9]/, 'number')
        // .pattern(/[^a-zA-Z0-9]/, 'special character')
        .required()
        .messages({
            'string.min': 'Password must be at least 8 characters long',
            'string.pattern.name': 'Password must contain at least one {#name}'
        })
});


module.exports = {
    createAdminSchema,
};