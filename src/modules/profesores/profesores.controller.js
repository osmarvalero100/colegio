const service = require('./profesores.service');
const { ApiError } = require('../../utils/ApiError');

async function listar(req, res, next) { try { return res.json(await service.listar(req.query)); } catch (e) { return next(e); } }
async function obtenerPorId(req, res, next) { try { return res.json(await service.obtenerPorId(req.params.id)); } catch (e) { return next(e); } }
async function crear(req, res, next) { try { return res.status(201).json(await service.crear(req.body)); } catch (e) { return next(e); } }
async function actualizar(req, res, next) { try { return res.json(await service.actualizar(req.params.id, req.body)); } catch (e) { return next(e); } }
async function eliminar(req, res, next) { try { return res.json(await service.eliminar(req.params.id)); } catch (e) { return next(e); } }
async function asignarMaterias(req, res, next) { try { return res.json(await service.asignarMaterias(req.params.id, req.body.materia_ids)); } catch (e) { return next(e); } }

async function meMaterias(req, res, next) {
  try {
    if (req.user.personType !== 'profesor') throw new ApiError(403, 'FORBIDDEN', 'Solo profesores');
    return res.json(await service.materiasDeProfesor(req.user.personId, req.query.anio_lectivo_id));
  } catch (e) { return next(e); }
}

async function meHorario(req, res, next) {
  try {
    if (req.user.personType !== 'profesor') throw new ApiError(403, 'FORBIDDEN', 'Solo profesores');
    return res.json(await service.horarioDeProfesor(req.user.personId, req.query.anio_lectivo_id));
  } catch (e) { return next(e); }
}

async function meEstudiantes(req, res, next) {
  try {
    if (req.user.personType !== 'profesor') throw new ApiError(403, 'FORBIDDEN', 'Solo profesores');
    return res.json(await service.estudiantesDeProfesor(req.user.personId, req.query.anio_lectivo_id));
  } catch (e) { return next(e); }
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar, asignarMaterias, meMaterias, meHorario, meEstudiantes };
