const service = require('./notificaciones.service');

async function listar(req, res, next) {
  try { return res.json(await service.listar(req.user.userId, req.query)); } catch (e) { return next(e); }
}
async function contarNoLeidas(req, res, next) {
  try { return res.json(await service.contarNoLeidas(req.user.userId)); } catch (e) { return next(e); }
}
async function marcarLeida(req, res, next) {
  try { return res.json(await service.marcarLeida(req.params.id, req.user.userId)); } catch (e) { return next(e); }
}
async function marcarTodasLeidas(req, res, next) {
  try { return res.json(await service.marcarTodasLeidas(req.user.userId)); } catch (e) { return next(e); }
}

module.exports = { listar, contarNoLeidas, marcarLeida, marcarTodasLeidas };
