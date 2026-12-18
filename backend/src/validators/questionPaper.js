const Joi = require('joi');

const createQuestionPaperSchema = Joi.object({
    title: Joi.string().max(255).required(),
    designation_id: Joi.number().integer().required(),
    description: Joi.string().allow(null, '').optional(),
    difficulty_status_id: Joi.number().integer().allow(null, '').optional(),
    difficulty_level: Joi.alternatives().try(Joi.number().integer(), Joi.string()).required(),
    total_marks: Joi.number().integer().min(0).allow(null, '').optional(),
    duration_minutes: Joi.number().integer().min(0).allow(null, '').optional(),
    status_id: Joi.number().integer().optional(),
    policy_id: Joi.number().integer().allow(null, '').optional()
});

const updateQuestionPaperInfoSchema = Joi.object({
    title: Joi.string().max(255).optional(),
    designation_id: Joi.number().integer().required(),
    description: Joi.string().allow(null, '').optional(),
    difficulty_status_id: Joi.number().integer().allow(null, '').optional(),
    difficulty_level: Joi.alternatives().try(Joi.number().integer(), Joi.string()).required(),
    total_marks: Joi.number().integer().min(0).allow(null, '').optional(),
    duration_minutes: Joi.number().integer().min(0).allow(null, '').optional(),
    status_id: Joi.number().integer().optional(),
    policy_id: Joi.number().integer().allow(null, '').optional()
});

const updateQuestionPaperQuestionsSchema = Joi.object({
    sections: Joi.array().items(
        Joi.object({
            paper_section_id: Joi.number().integer().optional().allow(null, ''),
            name: Joi.string().max(150).required(),
            instruction_text: Joi.string().allow(null, '').optional(),
            max_allowed_minutes: Joi.number().integer().min(0).allow(null, '').optional(),
            fixed_time: Joi.number().integer().valid(1, 2).optional().default(2),
            position: Joi.number().precision(2).optional(),
            questions: Joi.array().items(
                Joi.object({
                    question_id: Joi.number().integer().required(),
                    assigned_marks: Joi.number().precision(2).optional(),
                    is_required: Joi.number().integer().valid(0, 1).optional().default(1)
                })
            ).required()
        })
    ).required()
});

module.exports = {
    createQuestionPaperSchema,
    updateQuestionPaperInfoSchema,
    updateQuestionPaperQuestionsSchema
};
