const service = require('./horarios.service');
const { ApiError } = require('../../utils/ApiError');

async function listar(req, res, next) {
  try {
    if (req.user.rolCodigo === 'ESTUDIANTE') {
      return res.json({ data: await service.horarioDeEstudiante(req.user.personId), pagination: { total: 0 } });
    }
    if (req.user.rolCodigo === 'TUTOR') {
      const estudianteId = req.query.estudiante_id;
      if (!estudianteId) throw new ApiError(400, 'VALIDATION_ERROR', 'Indique estudiante_id');
      const { estudiantesDeTutor } = require('../tutores/tutores.service');
      const hijos = await estudiantesDeTutor(req.user.personId);
      if (!hijos.some((h) => h.id === Number(estudianteId))) {
        throw new ApiError(403, 'FORBIDDEN', 'No tienes acceso al horario de ese estudiante');
      }
      return res.json({ data: await service.horarioDeEstudiante(estudianteId), pagination: { total: 0 } });
    }
    if (req.user.rolCodigo === 'PROFESOR') {
      const { horarioDeProfesor } = require('../profesores/profesores.service');
      return res.json({ data: await horarioDeProfesor(req.user.personId, req.query.anio_lectivo_id), pagination: { total: 0 } });
    }
    return res.json(await service.listar(req.query));
  } catch (e) { return next(e); }
}

async function obtenerPorId(req, res, next) { try { return res.json(await service.obtenerPorId(req.params.id)); } catch (e) { return next(e); } }
async function crear(req, res, next) { try { return res.status(201).json(await service.crear(req.body)); } catch (e) { return next(e); } }
async function actualizar(req, res, next) { try { return res.json(await service.actualizar(req.params.id, req.body)); } catch (e) { return next(e); } }
async function eliminar(req, res, next) { try { return res.json(await service.eliminar(req.params.id)); } catch (e) { return next(e); } }

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar };
