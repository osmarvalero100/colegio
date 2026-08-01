const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./periodosAcademicos.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /periodos-academicos:
 *   get:
 *     tags: [Periodos Académicos]
 *     summary: Lista periodos académicos (filtro por anio_lectivo_id)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: anio_lectivo_id
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de periodos
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /periodos-academicos/{id}:
 *   get:
 *     tags: [Periodos Académicos]
 *     summary: Obtiene un periodo por id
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
 *         description: Periodo encontrado
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, controller.obtenerPorId);

/**
 * @swagger
 * /periodos-academicos:
 *   post:
 *     tags: [Periodos Académicos]
 *     summary: Crea un periodo académico (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PeriodoAcademico'
 *     responses:
 *       201:
 *         description: Creado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Periodo duplicado
 */
router.post('/', authRequired, requireRole('ADMIN'),
  [body('anio_lectivo_id').isInt(), body('numero').isInt(), body('nombre').trim().notEmpty(), validate],
  controller.crear);

/**
 * @swagger
 * /periodos-academicos/{id}:
 *   put:
 *     tags: [Periodos Académicos]
 *     summary: Actualiza un periodo académico (solo ADMIN)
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
 *             $ref: '#/components/schemas/PeriodoAcademico'
 *     responses:
 *       200:
 *         description: Actualizado
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN'),
  [body('anio_lectivo_id').isInt(), body('numero').isInt(), body('nombre').trim().notEmpty(), validate],
  controller.actualizar);

/**
 * @swagger
 * /periodos-academicos/{id}:
 *   delete:
 *     tags: [Periodos Académicos]
 *     summary: Elimina un periodo académico (solo ADMIN)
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
 *         description: Eliminado
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: En uso
 */
router.delete('/:id', authRequired, requireRole('ADMIN'), controller.eliminar);

module.exports = router;
