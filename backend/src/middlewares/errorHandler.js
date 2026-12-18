const logger = require('../utils/logger');
const { AppError } = require('../utils/errors');

const errorHandler = (err, req, res, next) => {
  let sanitizedBody = req.body;
  if (req.body) {
    try {
      const bodyStr = JSON.stringify(req.body);
      if (bodyStr.length > 1000) {
        sanitizedBody = {
          _truncated: true,
          length: bodyStr.length,
          preview: bodyStr.slice(0, 500) + '...'
        };
      }
    } catch (e) {
      sanitizedBody = '[Unparseable Body]';
    }
  }

  // Log error
  logger.error({
    message: err.message,
    stack: err.stack,
    statusCode: err.statusCode,
    path: req.path,
    method: req.method,
    body: sanitizedBody,
    params: req.params
  });

  // Handle known errors
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        name: err.name,
        message: err.message,
        details: err.details
      }
    });
  }

  // Handle Multer upload errors
  if (err.name === 'MulterError') {
    let message = err.message;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'File size is too large. Maximum size allowed is 5MB.';
    }
    return res.status(400).json({
      success: false,
      error: {
        name: 'MulterError',
        message: message,
        details: err.code
      }
    });
  }

  // Handle Sequelize errors
  if (err.name === 'SequelizeValidationError') {
    return res.status(400).json({
      success: false,
      error: {
        name: 'ValidationError',
        message: 'Validation failed',
        details: err.errors.map(e => ({
          field: e.path,
          message: e.message
        }))
      }
    });
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      success: false,
      error: {
        name: 'ConflictError',
        message: 'Duplicate entry',
        details: err.errors.map(e => ({
          field: e.path,
          message: e.message
        }))
      }
    });
  }

  if (err.name === 'SequelizeDatabaseError') {
    return res.status(500).json({
      success: false,
      error: {
        name: 'DatabaseError',
        message: 'Database operation failed',
        details: process.env.NODE_ENV === 'development' ? err.message : null
      }
    });
  }

  // Handle unknown errors
  res.status(500).json({
    success: false,
    error: {
      name: 'InternalServerError',
      message: 'An unexpected error occurred',
      details: process.env.NODE_ENV === 'development' ? err.message : null
    }
  });
};

module.exports = errorHandler;

