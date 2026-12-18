const Joi = require('joi');

const createCollegeSchema = Joi.object({
    name:               Joi.string().max(150).required(),
    college_type_id:    Joi.number().integer().required(),
    university_id:      Joi.number().integer().required(),
    district_id:        Joi.number().integer().required(),
    tuition_fee_details: Joi.string().max(255).allow(null, '').optional(),
    has_boys_hostel:    Joi.number().integer().valid(0, 1).optional(),
    has_girls_hostel:   Joi.number().integer().valid(0, 1).optional(),
    has_mess:           Joi.number().integer().valid(0, 1).optional(),
    has_transportation: Joi.number().integer().valid(0, 1).optional(),
    remarks:            Joi.string().allow(null, '').optional(),
    is_active:          Joi.number().integer().valid(0, 1).optional(),
});

const updateCollegeSchema = Joi.object({
    name:               Joi.string().max(150).optional(),
    college_type_id:    Joi.number().integer().optional(),
    university_id:      Joi.number().integer().optional(),
    district_id:        Joi.number().integer().optional(),
    tuition_fee_details: Joi.string().max(255).allow(null, '').optional(),
    has_boys_hostel:    Joi.number().integer().valid(0, 1).optional(),
    has_girls_hostel:   Joi.number().integer().valid(0, 1).optional(),
    has_mess:           Joi.number().integer().valid(0, 1).optional(),
    has_transportation: Joi.number().integer().valid(0, 1).optional(),
    remarks:            Joi.string().allow(null, '').optional(),
    is_active:          Joi.number().integer().valid(0, 1).optional(),
    status:             Joi.number().integer().valid(0, 1).optional(),
});

module.exports = { createCollegeSchema, updateCollegeSchema };
