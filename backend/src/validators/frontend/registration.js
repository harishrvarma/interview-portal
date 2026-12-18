'use strict';

const Joi = require('joi');

const checkRegistrationSchema = Joi.object({
    url_key: Joi.string().required()
});

const personalSchema = Joi.object({
    candidate_id: Joi.number().integer().allow(null, '').empty('').default(null),
    draft_token: Joi.string().trim().allow(null, '').empty('').default(null),
    assessment_id: Joi.number().integer().required(),
    first_name: Joi.string().trim().max(100).required(),
    middle_name: Joi.string().trim().max(100).allow('', null),
    surname: Joi.string().trim().max(100).required(),
    email: Joi.string().trim().email().max(150).required(),
    mobile_number: Joi.string().trim().pattern(/^[0-9]{10}$/).required().messages({
        'string.pattern.base': 'Mobile number must be exactly 10 digits'
    }),
    is_whatsapp_number: Joi.any().allow(null, '').empty('').default(true),
    alternate_mobile_number: Joi.string().trim().pattern(/^[0-9]{10}$/).when('is_whatsapp_number', {
        is: Joi.any().valid(false, 0, '0', 'false'),
        then: Joi.required(),
        otherwise: Joi.allow('', null).empty('').default(null)
    }).messages({
        'string.pattern.base': 'WhatsApp number must be exactly 10 digits',
        'any.required': 'WhatsApp number is required'
    }),
    dob: Joi.date().max(new Date(new Date().setFullYear(new Date().getFullYear() - 20))).required().messages({
        'date.max': 'You must be at least 20 years old',
        'any.required': 'Date of birth is required'
    }),
    gender: Joi.string().valid('Male', 'Female', 'Other').required()
});

const academicSchema = Joi.object({
    candidate_id: Joi.number().integer().required(),
    college_id: Joi.number().integer().allow(null).empty('').default(null),
    course_id: Joi.number().integer().allow(null).empty('').default(null),
    branch_id: Joi.number().integer().allow(null).empty('').default(null),
    graduation_year: Joi.number().integer().min(1900).max(2100).allow(null).empty('').default(null),
    current_semester: Joi.number().integer().min(1).max(12).allow(null).empty('').default(null),
    current_backlog_count: Joi.number().integer().min(0).allow('', null).empty('').default(0),
    cgpa_score: Joi.number().greater(0).max(10).allow(null).empty('').default(null),
    education_board: Joi.string().valid('GSEB', 'CBSE').allow(null, '').empty('').default(null),
    ssc_percentage_percentile: Joi.number().greater(0).max(100).allow(null).empty('').default(null),
    education_track: Joi.string().valid('HSC', 'Diploma').allow(null, '').empty('').default(null),
    diploma_percentage: Joi.number().greater(0).max(100).allow(null, '').empty('').default(null),
    hsc_stream: Joi.string().valid('Science', 'Commerce', 'Arts').allow(null, '').empty('').default(null),
    hsc_percentile: Joi.number().greater(0).max(100).allow(null, '').empty('').default(null),
    hsc_percentage: Joi.number().greater(0).max(100).allow(null, '').empty('').default(null),
    physics_marks: Joi.number().integer().greater(0).max(100).allow(null).empty('').default(null),
    chemistry_marks: Joi.number().integer().greater(0).max(100).allow(null).empty('').default(null),
    maths_marks: Joi.number().integer().greater(0).max(100).allow(null).empty('').default(null),
    jee_percentile: Joi.number().greater(0).max(100).allow(null, '').empty('').default(null),
    gujcet_percentile: Joi.number().greater(0).max(120).allow(null, '').empty('').default(null),
    interested_designation_id: Joi.number().integer().allow(null).empty('').default(null),
    category_id: Joi.any().allow(null, '').empty('').default(null),
    category_ids: Joi.array().items(Joi.any()).allow(null).empty('').default([])
});

const documentsSchema = Joi.object({
    candidate_id: Joi.number().integer().required(),
    linkedin_url: Joi.string().trim().uri().max(255).allow('', null),
    github_url: Joi.string().trim().uri().max(255).allow('', null),
    portfolio_url: Joi.string().trim().uri().max(255).allow('', null),
    is_submit: Joi.any().optional()
});

module.exports = {
    checkRegistrationSchema,
    personalSchema,
    academicSchema,
    documentsSchema
};
