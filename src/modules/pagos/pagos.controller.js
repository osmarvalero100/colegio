const service = require('./pagos.service');
const { ApiError } = require('../../utils/ApiError');

async function listar(req, res, next) {
  try {
    if (req.user.rolCodigo === 'ESTUDIANTE') {
      throw new ApiError(403, 'FORBIDDEN', 'Los estudiantes no pueden consultar pagos');
    }
    return res.json(await service.listar(req.query, req.user));
  } catch (e) { return next(e); }
}

async function obtenerPorId(req, res, next) { try { return res.json(await service.obtenerPorId(req.params.id)); } catch (e) { return next(e); } }

async function resumen(req, res, next) { try { return res.json(await service.resumen(req.query)); } catch (e) { return next(e); } }
async function crear(req, res, next) { try { return res.status(201).json(await service.crear(req.body)); } catch (e) { return next(e); } }
async function pagar(req, res, next) { try { return res.json(await service.pagar(req.params.id, req.body)); } catch (e) { return next(e); } }
async function actualizar(req, res, next) { try { return res.json(await service.actualizar(req.params.id, req.body)); } catch (e) { return next(e); } }
async function eliminar(req, res, next) { try { return res.json(await service.eliminar(req.params.id)); } catch (e) { return next(e); } }

module.exports = { listar, obtenerPorId, resumen, crear, pagar, actualizar, eliminar };
