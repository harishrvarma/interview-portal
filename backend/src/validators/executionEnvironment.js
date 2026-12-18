'use strict';
const Joi = require('joi');

const createSchema = Joi.object({
    runtime_name: Joi.string().max(100).required(),
    runtime_code: Joi.string().max(50).required(),
    runtime_type: Joi.string().valid('programming_language', 'database', 'scripting', 'shell', 'other').required(),
    judge0_language_id: Joi.number().integer().allow(null).optional(),
    judge0_language_name: Joi.string().max(255).allow(null, '').optional(),
    monaco_language_id: Joi.string().max(50).allow(null, '').optional(),
    file_extension: Joi.string().max(20).allow(null, '').optional(),
    version: Joi.string().max(100).allow(null, '').optional(),
    supports_stdin: Joi.number().integer().valid(0, 1).optional(),
    supports_function_mode: Joi.number().integer().valid(0, 1).optional(),
    is_supported_in_judge0: Joi.number().integer().valid(0, 1).optional(),
    is_supported_in_monaco: Joi.number().integer().valid(0, 1).optional(),
    is_working: Joi.number().integer().valid(0, 1).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
    execution_engine: Joi.string().valid('judge0', 'custom_api').optional(),
    execution_api_url: Joi.string().max(255).allow(null, '').optional(),
    data_type: Joi.object().allow(null).optional()
});

const updateSchema = Joi.object({
    runtime_name: Joi.string().max(100).optional(),
    runtime_code: Joi.string().max(50).optional(),
    runtime_type: Joi.string().valid('programming_language', 'database', 'scripting', 'shell', 'other').optional(),
    judge0_language_id: Joi.number().integer().allow(null).optional(),
    judge0_language_name: Joi.string().max(255).allow(null, '').optional(),
    monaco_language_id: Joi.string().max(50).allow(null, '').optional(),
    file_extension: Joi.string().max(20).allow(null, '').optional(),
    version: Joi.string().max(100).allow(null, '').optional(),
    supports_stdin: Joi.number().integer().valid(0, 1).optional(),
    supports_function_mode: Joi.number().integer().valid(0, 1).optional(),
    is_supported_in_judge0: Joi.number().integer().valid(0, 1).optional(),
    is_supported_in_monaco: Joi.number().integer().valid(0, 1).optional(),
    is_working: Joi.number().integer().valid(0, 1).optional(),
    is_active: Joi.number().integer().valid(0, 1).optional(),
    execution_engine: Joi.string().valid('judge0', 'custom_api').optional(),
    execution_api_url: Joi.string().max(255).allow(null, '').optional(),
    data_type: Joi.object().allow(null).optional()
});

module.exports = { createSchema, updateSchema };
