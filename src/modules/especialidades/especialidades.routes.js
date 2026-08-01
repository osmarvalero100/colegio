const router = require('express').Router();
const { body, param } = require('express-validator');
const controller = require('./especialidades.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /especialidades:
 *   get:
 *     tags: [Especialidades]
 *     summary: Lista especialidades (con búsqueda y paginación)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 100
 *     responses:
 *       200:
 *         description: Lista de especialidades
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /especialidades/{id}:
 *   get:
 *     tags: [Especialidades]
 *     summary: Obtiene una especialidad por id
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Especialidad encontrada
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, controller.obtenerPorId);

/**
 * @swagger
 * /especialidades:
 *   post:
 *     tags: [Especialidades]
 *     summary: Crea una especialidad (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Especialidad'
 *     responses:
 *       201:
 *         description: Creada
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Nombre duplicado
 */
router.post('/', authRequired, requireRole('ADMIN'), [body('nombre').trim().notEmpty().withMessage('El nombre es requerido'), validate], controller.crear);

/**
 * @swagger
 * /especialidades/{id}:
 *   put:
 *     tags: [Especialidades]
 *     summary: Actualiza una especialidad (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Especialidad'
 *     responses:
 *       200:
 *         description: Actualizada
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN'), [param('id').isInt(), body('nombre').trim().notEmpty(), validate], controller.actualizar);

/**
 * @swagger
 * /especialidades/{id}:
 *   delete:
 *     tags: [Especialidades]
 *     summary: Elimina una especialidad (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Eliminada
 *       403:
 *         description: Sin permisos
 *       404:
 *         description: No existe
 *       409:
 *         description: En uso
 */
router.delete('/:id', authRequired, requireRole('ADMIN'), controller.eliminar);

module.exports = router;
