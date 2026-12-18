const Joi = require('joi');

const createAssessmentSchema = Joi.object({
    assessment_code: Joi.string().max(50).required(),
    title: Joi.string().max(255).required(),
    description: Joi.string().allow('', null).optional(),
    template_id: Joi.number().integer().allow('', null).optional(),
    assessment_type_id: Joi.number().integer().allow('', null).optional(),
    max_attempts: Joi.number().integer().min(1).allow('', null).optional(),
    registration_required: Joi.number().integer().valid(1).default(1).optional(),
    registration_url_key: Joi.string().max(150).required(),
    registration_start_at: Joi.date().iso().required(),
    registration_end_at: Joi.date().iso().required(),
    assessment_status_id: Joi.number().integer().optional(),
    created_by_id: Joi.number().integer().optional(),
    approved_by_id: Joi.number().integer().allow('', null).optional(),

    // Tab 2 Mappings
    college_ids: Joi.array().items(Joi.number().integer()).min(1).required(),
    course_ids: Joi.array().items(Joi.number().integer()).min(1).required(),
    branch_ids: Joi.array().items(Joi.number().integer()).min(1).required(),

    // Categories and Designations
    category_ids: Joi.array().items(Joi.number().integer()).optional(),
    designation_ids: Joi.array().items(Joi.number().integer()).min(1).required(),
});

const updateAssessmentSchema = Joi.object({
    assessment_code: Joi.string().max(50).optional(),
    title: Joi.string().max(255).optional(),
    description: Joi.string().allow('', null).optional(),
    template_id: Joi.number().integer().allow('', null).optional(),
    assessment_type_id: Joi.number().integer().allow('', null).optional(),
    max_attempts: Joi.number().integer().min(1).allow('', null).optional(),
    registration_required: Joi.number().integer().valid(1).default(1).optional(),
    registration_url_key: Joi.string().max(150).allow('', null).optional(),
    registration_start_at: Joi.date().iso().allow('', null).optional(),
    registration_end_at: Joi.date().iso().allow('', null).optional(),
    assessment_status_id: Joi.number().integer().optional(),
    created_by_id: Joi.number().integer().optional(),
    approved_by_id: Joi.number().integer().allow('', null).optional(),

    // Tab 2 Mappings
    college_ids: Joi.array().items(Joi.number().integer()).optional(),
    course_ids: Joi.array().items(Joi.number().integer()).optional(),
    branch_ids: Joi.array().items(Joi.number().integer()).optional(),

    // Categories and Designations
    category_ids: Joi.array().items(Joi.number().integer()).optional(),
    designation_ids: Joi.array().items(Joi.number().integer()).optional(),

    // Tab 3 Papers Mapping & Config
    papers: Joi.array().items(Joi.object({
        assessment_paper_id: Joi.number().integer().optional(),
        assessment_id: Joi.number().integer().optional(),
        paper_id: Joi.number().integer().required(),
        url_key: Joi.string().max(150).allow('', null).optional(),
        passing_percentage: Joi.number().min(0).max(100).allow('', null).optional(),
        shuffle_questions: Joi.number().integer().valid(0, 1).optional(),
        shuffle_options: Joi.number().integer().valid(0, 1).optional(),
        negative_marking_enabled: Joi.number().integer().valid(0, 1).optional(),
        negative_mark_percentage: Joi.number().min(0).max(100).allow('', null).optional(),
        auto_submit_on_violation: Joi.number().integer().valid(0, 1).optional(),
        instructions: Joi.string().allow('', null).optional(),
        exam_date: Joi.string().allow('', null).optional(),
        exam_start_time: Joi.string().allow('', null).optional(),
        exam_end_time: Joi.string().allow('', null).optional(),
        is_active: Joi.number().integer().valid(0, 1).optional(),
        title: Joi.string().allow('', null).optional(),
        paper: Joi.object().optional(),
        createdAt: Joi.any().optional(),
        updatedAt: Joi.any().optional(),
    })).optional(),
});

module.exports = { createAssessmentSchema, updateAssessmentSchema };
