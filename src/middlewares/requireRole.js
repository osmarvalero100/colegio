function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rolCodigo)) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'No tienes permisos para esta acción' },
      });
    }
    return next();
  };
}

module.exports = { requireRole };
