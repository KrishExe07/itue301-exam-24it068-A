/**
 * Structured 404 handler for unmatched API routes.
 */
const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    error: 'NotFound',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Global Express error handler (must be registered last).
 * Maps Mongoose ValidationError -> 400, CastError -> 400, Duplicate Key -> 409.
 */
const globalErrorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Mongoose Schema ValidationError -> 400 Bad Request
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      error: 'ValidationError',
      message: details.join('; '),
      details,
    });
  }

  // Mongoose invalid ObjectId / type CastError -> 400 Bad Request
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: 'CastError',
      message: `Invalid value for ${err.path}: ${err.value}`,
    });
  }

  // MongoDB duplicate unique key error -> 409 Conflict
  if (err.code === 11000) {
    const duplicateFields = err.keyValue ? Object.keys(err.keyValue).join(', ') : 'field';
    return res.status(409).json({
      success: false,
      error: 'DuplicateKeyError',
      message: `Duplicate value for ${duplicateFields}. Resource already exists.`,
    });
  }

  // JWT errors -> 401 Unauthorized
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: err.name,
      message: 'Invalid or expired authentication token.',
    });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    error: err.name || 'ServerError',
    message: err.message || 'Internal server error',
  });
};

module.exports = {
  notFoundHandler,
  globalErrorHandler,
};
