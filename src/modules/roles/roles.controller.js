const service = require('./roles.service');

async function listar(req, res, next) {
  try { return res.json(await service.listar()); } catch (e) { return next(e); }
}

module.exports = { listar };
