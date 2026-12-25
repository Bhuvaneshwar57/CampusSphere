function errorHandler(err, _req, res, _next) {
  console.error('[CampusSphere Error]', err.message);

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'Uploaded file exceeds the maximum allowed size limit.',
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A duplicate record already exists for this entry.',
    });
  }

  const statusCode = err.statusCode || (err.message && err.message.includes('not allowed') ? 400 : 500);
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
  });
}

module.exports = { errorHandler };
