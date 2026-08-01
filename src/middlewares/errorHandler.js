const { ApiError } = require('../utils/ApiError');

function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    const body = { error: { code: err.code, message: err.message } };
    if (err.details) body.error.details = err.details;
    return res.status(err.status).json(body);
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      error: { code: 'DUPLICATE_ENTRY', message: 'Ya existe un registro con los mismos datos' },
    });
  }
  if (err.code === 'ER_NO_REFERENCED_ROW' || err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({
      error: { code: 'INVALID_REFERENCE', message: 'Se referenció un registro que no existe' },
    });
  }
  if (err.code === 'ER_ROW_IS_REFERENCED' || err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(409).json({
      error: { code: 'RECORD_IN_USE', message: 'El registro no puede eliminarse porque está en uso' },
    });
  }
  if (err.code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
    return res.status(400).json({
      error: { code: 'CHECK_VIOLATED', message: 'El registro no cumple las reglas de la base de datos' },
    });
  }

  console.error('[errorHandler]', err);
  if (process.env.NODE_ENV === 'production') {
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor' } });
  }
  return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
}

module.exports = { errorHandler };
