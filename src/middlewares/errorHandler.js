const { errorResponse } = require('../utils/response');

const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);
  
  if (err.name === 'ValidationError') {
    return errorResponse(res, err.message, 400);
  }
  
  if (err.name === 'CastError') {
    return errorResponse(res, 'Invalid ID format', 400);
  }
  
  if (err.code === 11000) {
    return errorResponse(res, 'Duplicate entry exists', 409);
  }
  
  return errorResponse(res, err.message || 'Internal server error', err.statusCode || 500);
};

module.exports = errorHandler;
