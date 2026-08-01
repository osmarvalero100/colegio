const service = require('./materias.service');

async function listar(req, res, next) {
  try { return res.json(await service.listar(req.query)); } catch (e) { return next(e); }
}
async function obtenerPorId(req, res, next) {
  try { return res.json(await service.obtenerPorId(req.params.id, req.query.conProfesores === 'true')); } catch (e) { return next(e); }
}
async function crear(req, res, next) {
  try { return res.status(201).json(await service.crear(req.body)); } catch (e) { return next(e); }
}
async function actualizar(req, res, next) {
  try { return res.json(await service.actualizar(req.params.id, req.body)); } catch (e) { return next(e); }
}
async function eliminar(req, res, next) {
  try { return res.json(await service.eliminar(req.params.id)); } catch (e) { return next(e); }
}
async function asignarProfesores(req, res, next) {
  try { return res.json(await service.asignarProfesores(req.params.id, req.body.profesor_ids)); } catch (e) { return next(e); }
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar, asignarProfesores };
