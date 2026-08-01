const service = require('./matriculas.service');
const { ApiError } = require('../../utils/ApiError');

async function listar(req, res, next) {
  try {
    if (req.user.rolCodigo === 'ESTUDIANTE') {
      const data = await service.listar({ ...req.query, estudiante_id: req.user.personId, page: 1, limit: 100 });
      return res.json(data);
    }
    if (req.user.rolCodigo === 'TUTOR') {
      const { estudiantesDeTutor } = require('../tutores/tutores.service');
      const hijos = await estudiantesDeTutor(req.user.personId);
      const ids = hijos.map((h) => h.id);
      if (!ids.length) return res.json({ data: [], pagination: { total: 0 } });
      return res.json(await service.listar({ ...req.query, estudiante_id: ids.join(','), page: 1, limit: 100 }));
    }
    return res.json(await service.listar(req.query));
  } catch (e) { return next(e); }
}

async function obtenerPorId(req, res, next) {
  try { return res.json(await service.obtenerPorId(req.params.id)); } catch (e) { return next(e); }
}

async function crear(req, res, next) {
  try { return res.status(201).json(await service.crear(req.body, req.user)); } catch (e) { return next(e); }
}

async function cambiarEstado(req, res, next) {
  try { return res.json(await service.cambiarEstado(req.params.id, req.body.estado, req.user)); } catch (e) { return next(e); }
}

async function actualizar(req, res, next) {
  try { return res.json(await service.actualizar(req.params.id, req.body)); } catch (e) { return next(e); }
}

async function eliminar(req, res, next) {
  try { return res.json(await service.eliminar(req.params.id)); } catch (e) { return next(e); }
}

module.exports = { listar, obtenerPorId, crear, cambiarEstado, actualizar, eliminar };
