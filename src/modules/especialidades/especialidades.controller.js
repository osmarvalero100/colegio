const service = require('./especialidades.service');

async function listar(req, res, next) {
  try {
    return res.json(await service.listar(req.query));
  } catch (err) { return next(err); }
}

async function obtenerPorId(req, res, next) {
  try {
    return res.json(await service.obtenerPorId(req.params.id));
  } catch (err) { return next(err); }
}

async function crear(req, res, next) {
  try {
    return res.status(201).json(await service.crear(req.body));
  } catch (err) { return next(err); }
}

async function actualizar(req, res, next) {
  try {
    return res.json(await service.actualizar(req.params.id, req.body));
  } catch (err) { return next(err); }
}

async function eliminar(req, res, next) {
  try {
    return res.json(await service.eliminar(req.params.id));
  } catch (err) { return next(err); }
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar };
