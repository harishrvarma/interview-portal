const Joi = require('joi');

const createAssessmentCandidateSchema = Joi.object({
    // Candidate details
    first_name: Joi.string().pattern(/^[A-Za-z]+$/).min(2).required().messages({
        'string.pattern.base': 'First name must contain only letters',
        'string.min': 'First name must be at least 2 characters long'
    }),
    middle_name: Joi.string().pattern(/^[A-Za-z]*$/).allow(null, '').optional().messages({
        'string.pattern.base': 'Middle name must contain only letters'
    }),
    surname: Joi.string().pattern(/^[A-Za-z]+$/).min(2).required().messages({
        'string.pattern.base': 'Surname must contain only letters',
        'string.min': 'Surname must be at least 2 characters long'
    }),
    email: Joi.string().email().required(),
    mobile_number: Joi.string().pattern(/^[0-9]{10}$/).required().messages({
        'string.pattern.base': 'Mobile number must be a valid 10-digit number'
    }),
    
    // Campus profile details
    college_id: Joi.number().integer().required(),
    course_id: Joi.number().integer().required(),
    branch_id: Joi.number().integer().required(),
    interested_designation_id: Joi.number().integer().required(),
    
    // Mapping details
    assessment_id: Joi.number().integer().required(),
    registration_number: Joi.string().required(),
    status_id: Joi.number().integer().required(),
    
    // Categories (Technologies)
    category_ids: Joi.array().items(Joi.number().integer()).optional(),
});

const updateAssessmentCandidateSchema = Joi.object({
    // Candidate details
    first_name: Joi.string().pattern(/^[A-Za-z]+$/).min(2).optional().messages({
        'string.pattern.base': 'First name must contain only letters',
        'string.min': 'First name must be at least 2 characters long'
    }),
    middle_name: Joi.string().pattern(/^[A-Za-z]*$/).allow(null, '').optional().messages({
        'string.pattern.base': 'Middle name must contain only letters'
    }),
    surname: Joi.string().pattern(/^[A-Za-z]+$/).min(2).optional().messages({
        'string.pattern.base': 'Surname must contain only letters',
        'string.min': 'Surname must be at least 2 characters long'
    }),
    email: Joi.string().email().optional(),
    mobile_number: Joi.string().pattern(/^[0-9]{10}$/).optional().messages({
        'string.pattern.base': 'Mobile number must be a valid 10-digit number'
    }),
    
    // Campus profile details
    college_id: Joi.number().integer().optional(),
    course_id: Joi.number().integer().optional(),
    branch_id: Joi.number().integer().optional(),
    interested_designation_id: Joi.number().integer().optional(),
    
    // Mapping details
    assessment_id: Joi.number().integer().optional(),
    registration_number: Joi.string().optional(),
    status_id: Joi.number().integer().optional(),
    
    // Categories (Technologies)
    category_ids: Joi.array().items(Joi.number().integer()).optional(),
});

module.exports = {
    createAssessmentCandidateSchema,
    updateAssessmentCandidateSchema
};
