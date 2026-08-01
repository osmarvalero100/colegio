const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./horarios.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /horarios:
 *   get:
 *     tags: [Horarios]
 *     summary: Lista horarios. ADMIN/SECRETARIA todo; PROFESOR su horario; ESTUDIANTE el suyo; TUTOR el del estudiante seleccionado
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: grado_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: profesor_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: materia_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: anio_lectivo_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: dia
 *         schema:
 *           type: string
 *       - in: query
 *         name: estudiante_id
 *         schema:
 *           type: integer
 *           description: Solo rol TUTOR
 *     responses:
 *       200:
 *         description: Lista de horarios
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Sin acceso
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /horarios/{id}:
 *   get:
 *     tags: [Horarios]
 *     summary: Obtiene un horario por id (ADMIN/SECRETARIA)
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
 *         description: Horario encontrado
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.obtenerPorId);

/**
 * @swagger
 * /horarios:
 *   post:
 *     tags: [Horarios]
 *     summary: Crea un horario (ADMIN/SECRETARIA). Valida solapamientos de profesor, grado y aula
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Horario'
 *     responses:
 *       201:
 *         description: Horario creado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Conflicto de horario (profesor, grado o aula)
 */
router.post('/', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [
    body('materia_id').isInt(),
    body('profesor_id').isInt(),
    body('grado_id').isInt(),
    body('dia').trim().notEmpty(),
    body('hora_inicio').notEmpty(),
    body('hora_fin').notEmpty(),
    validate,
  ],
  controller.crear);

/**
 * @swagger
 * /horarios/{id}:
 *   put:
 *     tags: [Horarios]
 *     summary: Actualiza un horario (ADMIN/SECRETARIA). Valida solapamientos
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
 *             $ref: '#/components/schemas/Horario'
 *     responses:
 *       200:
 *         description: Actualizado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Conflicto de horario
 */
router.put('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [body('hora_fin').notEmpty(), validate],
  controller.actualizar);

/**
 * @swagger
 * /horarios/{id}:
 *   delete:
 *     tags: [Horarios]
 *     summary: Elimina un horario (ADMIN/SECRETARIA)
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
 *       404:
 *         description: No existe
 */
router.delete('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.eliminar);

module.exports = router;
