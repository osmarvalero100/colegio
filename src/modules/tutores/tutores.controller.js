const service = require('./tutores.service');
const { ApiError } = require('../../utils/ApiError');

async function listar(req, res, next) { try { return res.json(await service.listar(req.query)); } catch (e) { return next(e); } }
async function obtenerPorId(req, res, next) { try { return res.json(await service.obtenerPorId(req.params.id)); } catch (e) { return next(e); } }
async function crear(req, res, next) { try { return res.status(201).json(await service.crear(req.body)); } catch (e) { return next(e); } }
async function actualizar(req, res, next) { try { return res.json(await service.actualizar(req.params.id, req.body)); } catch (e) { return next(e); } }
async function eliminar(req, res, next) { try { return res.json(await service.eliminar(req.params.id)); } catch (e) { return next(e); } }

async function misEstudiantes(req, res, next) {
  try {
    if (req.user.personType !== 'tutor' || !req.user.personId) {
      throw new ApiError(403, 'FORBIDDEN', 'Solo los tutores pueden consultar sus estudiantes');
    }
    return res.json(await service.estudiantesDeTutor(req.user.personId));
  } catch (e) { return next(e); }
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar, misEstudiantes };
