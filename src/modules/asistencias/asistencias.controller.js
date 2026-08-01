const service = require('./asistencias.service');

async function listar(req, res, next) { try { return res.json(await service.listar(req.query, req.user)); } catch (e) { return next(e); } }
async function obtenerPorId(req, res, next) { try { return res.json(await service.obtenerPorId(req.params.id)); } catch (e) { return next(e); } }
async function crearMasivo(req, res, next) { try { return res.status(201).json(await service.crearMasivo(req.body, req.user)); } catch (e) { return next(e); } }
async function actualizar(req, res, next) { try { return res.json(await service.actualizar(req.params.id, req.body, req.user)); } catch (e) { return next(e); } }
async function eliminar(req, res, next) { try { return res.json(await service.eliminar(req.params.id, req.user)); } catch (e) { return next(e); } }
async function resumenMensual(req, res, next) { try { return res.json(await service.resumenMensual(req.query)); } catch (e) { return next(e); } }
async function resumenEstudiante(req, res, next) { try { return res.json(await service.resumenEstudiante(req.params.id, req.query.anio, req.query.mes, req.user)); } catch (e) { return next(e); } }

module.exports = { listar, obtenerPorId, crearMasivo, actualizar, eliminar, resumenMensual, resumenEstudiante };
