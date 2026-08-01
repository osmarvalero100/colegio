const service = require('./notas.service');

async function listar(req, res, next) {
  try { return res.json(await service.listar(req.query, req.user)); } catch (e) { return next(e); }
}
async function obtenerPorId(req, res, next) {
  try { return res.json(await service.obtenerPorId(req.params.id)); } catch (e) { return next(e); }
}
async function planilla(req, res, next) {
  try { return res.json(await service.planilla(req.query)); } catch (e) { return next(e); }
}
async function promedioEstudiante(req, res, next) {
  try { return res.json(await service.promedioEstudiante(req.params.id, req.query.anio_lectivo_id, req.user)); } catch (e) { return next(e); }
}
async function crear(req, res, next) {
  try { return res.status(201).json(await service.crear(req.body, req.user)); } catch (e) { return next(e); }
}
async function actualizar(req, res, next) {
  try { return res.json(await service.actualizar(req.params.id, req.body, req.user)); } catch (e) { return next(e); }
}
async function eliminar(req, res, next) {
  try { return res.json(await service.eliminar(req.params.id, req.user)); } catch (e) { return next(e); }
}

module.exports = { listar, obtenerPorId, planilla, promedioEstudiante, crear, actualizar, eliminar };
