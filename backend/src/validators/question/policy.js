const Joi = require('joi');

const createQuestionPolicySchema = Joi.object({
    title: Joi.string().max(255).required(),
    description: Joi.string().allow(null, '').optional(),
    total_marks: Joi.number().greater(0).required(),
    duration_minutes: Joi.number().integer().greater(0).required(),
    difficulty_status_id: Joi.number().integer().allow(null, '').optional(),
    difficulty_level: Joi.alternatives().try(Joi.number().integer(), Joi.string()).required(),
    designation_id: Joi.alternatives().try(Joi.number().integer(), Joi.string()).allow(null, '').optional(),
    is_active: Joi.number().integer().valid(0, 1).optional().default(1)
});

const updateQuestionPolicyInfoSchema = Joi.object({
    title: Joi.string().max(255).optional(),
    description: Joi.string().allow(null, '').optional(),
    total_marks: Joi.number().greater(0).optional(),
    duration_minutes: Joi.number().integer().greater(0).optional(),
    difficulty_status_id: Joi.number().integer().allow(null, '').optional(),
    difficulty_level: Joi.alternatives().try(Joi.number().integer(), Joi.string()).optional(),
    designation_id: Joi.alternatives().try(Joi.number().integer(), Joi.string()).allow(null, '').optional(),
    is_active: Joi.number().integer().valid(0, 1).optional()
});

const updateQuestionPolicyRuleSchema = Joi.object({
    sections: Joi.array().items(
        Joi.object({
            section_id: Joi.alternatives().try(Joi.number().integer(), Joi.string()).allow(null, '').optional(),
            name: Joi.string().required(),
            fixed_time: Joi.number().integer().optional().default(2),
            max_allowed_minutes: Joi.alternatives().try(Joi.number().integer(), Joi.string()).allow(null, '').optional(),
            instruction_text: Joi.string().allow(null, '').optional(),
            position: Joi.number().optional(),
            rules: Joi.array().items(
                Joi.object({
                    rule_id: Joi.alternatives().try(Joi.number().integer(), Joi.string()).allow(null, '').optional(),
                    category_id: Joi.alternatives().try(Joi.number().integer(), Joi.string()).required(),
                    question_type_id: Joi.alternatives().try(Joi.number().integer(), Joi.string()).required(),
                    difficulty_status_id: Joi.alternatives().try(Joi.number().integer(), Joi.string()).allow(null, '').optional(),
                    question_count: Joi.number().integer().min(1).required(),
                    position: Joi.number().optional()
                })
            ).optional()
        })
    ).required()
});

module.exports = {
    createQuestionPolicySchema,
    updateQuestionPolicyInfoSchema,
    updateQuestionPolicyRuleSchema
};
