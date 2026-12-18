const Joi = require('joi');

const createColumnGroupSchema = Joi.object({
    entity_id: Joi.number().integer().positive().required()
        .messages({ 'any.required': 'Entity is required.' }),
    group_code: Joi.string()
        .pattern(/^[a-z0-9_]+$/)
        .min(2)
        .max(100)
        .required()
        .messages({
            'string.pattern.base': 'Group code must contain only lowercase letters, numbers or underscores.',
            'string.min': 'Group code must be at least 2 characters.',
            'any.required': 'Group code is required.',
        }),
    group_name: Joi.string().min(2).max(150).required()
        .messages({ 'any.required': 'Group name is required.' }),
    position: Joi.number().min(0).precision(2).default(0.00),
    border_color: Joi.string().max(20).allow('', null).optional(),
    bg_color: Joi.string().max(20).allow('', null).optional(),
});

const updateColumnGroupSchema = Joi.object({
    entity_id:  Joi.number().integer().positive().optional(),
    group_code: Joi.string().pattern(/^[a-z0-9_]+$/).min(2).max(100).optional()
                    .messages({ 'string.pattern.base': 'Group code must contain only lowercase letters, numbers or underscores.' }),
    group_name: Joi.string().min(2).max(150).optional(),
    position:  Joi.number().min(0).precision(2).optional(),
    border_color: Joi.string().max(20).allow('', null).optional(),
    bg_color: Joi.string().max(20).allow('', null).optional(),
});

module.exports = {
    createColumnGroupSchema,
    updateColumnGroupSchema,
};
