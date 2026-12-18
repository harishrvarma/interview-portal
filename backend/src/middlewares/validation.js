const Joi = require('joi');

const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,     // Return all errors
      stripUnknown: true,    // Remove unknown fields (security)
      convert: true          // Auto-convert types
    });
    
    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/['"]/g, ''),
        type: detail.type
      }));

      return res.status(400).json({
        success: false,
        statusCode: 400,
        error: {
          name: 'ValidationError',
          message: 'Request validation failed',
          details: errors
        }
      });
    }

    req[property] = value;
    next();
  };
};

module.exports = { validate };