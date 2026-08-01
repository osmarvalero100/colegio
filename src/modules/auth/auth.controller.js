const service = require('./auth.service');

async function login(req, res, next) {
  try {
    const result = await service.login(req.body);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Token requerido' } });
    }
    let payload = null;
    try {
      payload = require('jsonwebtoken').verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Token inválido o expirado' } });
    }
    const result = await service.refresh(payload);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const result = await service.me(req.user.userId);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = { login, refresh, me };
