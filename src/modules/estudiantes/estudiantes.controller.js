const service = require('./estudiantes.service');
const { ApiError } = require('../../utils/ApiError');

async function listar(req, res, next) {
  try {
    if (req.user.rolCodigo === 'ESTUDIANTE') {
      throw new ApiError(403, 'FORBIDDEN', 'No tienes permisos para listar estudiantes');
    }
    if (req.user.rolCodigo === 'TUTOR') {
      throw new ApiError(403, 'FORBIDDEN', 'Usa /tutores/me/estudiantes para ver tus estudiantes');
    }
    if (req.user.rolCodigo === 'PROFESOR') {
      throw new ApiError(403, 'FORBIDDEN', 'Usa /profesores/me/estudiantes para ver tus estudiantes');
    }
    return res.json(await service.listar(req.query));
  } catch (e) { return next(e); }
}

async function obtenerPorId(req, res, next) {
  try {
    if (!(await service.puedeVerEstudiante(req.user, req.params.id))) {
      throw new ApiError(403, 'FORBIDDEN', 'No tienes permisos para ver este estudiante');
    }
    return res.json(await service.obtenerPorId(req.params.id));
  } catch (e) { return next(e); }
}

async function ficha(req, res, next) {
  try {
    if (!(await service.puedeVerEstudiante(req.user, req.params.id))) {
      throw new ApiError(403, 'FORBIDDEN', 'No tienes permisos para ver este estudiante');
    }
    return res.json(await service.ficha(req.params.id));
  } catch (e) { return next(e); }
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

module.exports = { listar, obtenerPorId, ficha, crear, actualizar, eliminar };
