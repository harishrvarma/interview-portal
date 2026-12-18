const Joi = require('joi');

const validateBase64Images = (value, helpers) => {
    if (!value) return value;
    const regex = /data:image\/[^;]+;base64,([A-Za-z0-9+/=\s]+)/g;
    let match;
    while ((match = regex.exec(value)) !== null) {
        const base64Data = match[1].replace(/\s/g, '');
        const sizeInBytes = Math.ceil(base64Data.length * 0.75);
        if (sizeInBytes > 2 * 1024 * 1024) {
            return helpers.message('Pasted image size exceeds the limit of 2 MB.');
        }
    }
    return value;
};

const categoryIdSchema = Joi.alternatives().try(
    Joi.array().items(Joi.number().integer()),
    Joi.number().integer(),
    Joi.string().allow(null, '')
).optional();

const sourceIdSchema = Joi.alternatives().try(
    Joi.number().integer(),
    Joi.string()
).allow(null, '').optional();

const sourcePrimaryIdSchema = Joi.string().max(255).allow(null, '').optional();

const createQuestionSchema = Joi.object({
    question_code: Joi.string().max(50).required(),
    question_text: Joi.string().max(16777215).custom(validateBase64Images).required(),
    instruction_text: Joi.string().max(65535).allow(null, '').optional(),
    answer_explanation: Joi.string().max(65535).allow(null, '').optional(),
    question_type_id: Joi.number().integer().required(),
    difficulty_status_id: Joi.number().integer().optional(),
    difficulty_level: Joi.alternatives().try(Joi.number().integer(), Joi.string()).allow(null, '').optional(),
    status_id: Joi.number().integer().optional(),
    source_id: sourceIdSchema,
    source_primary_id: sourcePrimaryIdSchema,
    category_id: categoryIdSchema,
    answer_text: Joi.string().allow(null, '').optional()
});

const updateQuestionInfoSchema = Joi.object({
    question_code: Joi.string().max(50).optional(),
    question_text: Joi.string().max(16777215).custom(validateBase64Images).optional(),
    instruction_text: Joi.string().max(65535).allow(null, '').optional(),
    answer_explanation: Joi.string().max(65535).allow(null, '').optional(),
    question_type_id: Joi.number().integer().optional(),
    difficulty_status_id: Joi.number().integer().optional(),
    difficulty_level: Joi.alternatives().try(Joi.number().integer(), Joi.string()).allow(null, '').optional(),
    status_id: Joi.number().integer().optional(),
    source_id: sourceIdSchema,
    source_primary_id: sourcePrimaryIdSchema,
    category_id: categoryIdSchema,
    answer_text: Joi.string().allow(null, '').optional()
});

const updateQuestionOptionsSchema = Joi.object({
    options: Joi.array().items(
        Joi.object({
            option_id: Joi.number().integer().optional().allow(null, ''),
            option_text: Joi.string().max(16777215).custom(validateBase64Images).required(),
            is_correct: Joi.number().integer().valid(0, 1).optional().default(0),
            position: Joi.number().precision(2).optional().allow(null, '')
        })
    ).required()
});

const updateQuestionCategoriesSchema = Joi.object({
    category_id: categoryIdSchema
});

const updateQuestionCodingSchema = Joi.object({
    config_json: Joi.any().optional(),
    execution_environments: Joi.array().items(Joi.string()).optional(),
    answer_text: Joi.string().allow(null, '').optional(),
    testCases: Joi.array().items(
        Joi.object({
            test_case_id: Joi.number().integer().optional(),
            input_data: Joi.string().allow(null, '').optional(),
            expected_output: Joi.string().allow(null, '').optional(),
            is_hidden: Joi.number().integer().valid(0, 1).optional().default(1),
            position: Joi.number().precision(2).optional().allow(null, '')
        })
    ).optional()
});

module.exports = {
    createQuestionSchema,
    updateQuestionInfoSchema,
    updateQuestionOptionsSchema,
    updateQuestionCategoriesSchema,
    updateQuestionCodingSchema
};
