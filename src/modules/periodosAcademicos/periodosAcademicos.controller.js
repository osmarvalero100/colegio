const service = require('./periodosAcademicos.service');

const handlers = {
  listar: async (req, res, next) => { try { return res.json(await service.listar(req.query)); } catch (e) { return next(e); } },
  obtenerPorId: async (req, res, next) => { try { return res.json(await service.obtenerPorId(req.params.id)); } catch (e) { return next(e); } },
  crear: async (req, res, next) => { try { return res.status(201).json(await service.crear(req.body)); } catch (e) { return next(e); } },
  actualizar: async (req, res, next) => { try { return res.json(await service.actualizar(req.params.id, req.body)); } catch (e) { return next(e); } },
  eliminar: async (req, res, next) => { try { return res.json(await service.eliminar(req.params.id)); } catch (e) { return next(e); } },
};

module.exports = handlers;
