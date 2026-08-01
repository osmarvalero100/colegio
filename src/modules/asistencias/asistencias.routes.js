const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./asistencias.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /asistencias:
 *   get:
 *     tags: [Asistencia]
 *     summary: Lista asistencias. ADMIN todo; SECRETARIA lectura; PROFESOR sus materias; ESTUDIANTE/TUTOR solo lo suyo
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: estudiante_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: materia_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: fecha
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: fecha_desde
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: fecha_hasta
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: grado_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: anio
 *         schema:
 *           type: integer
 *       - in: query
 *         name: mes
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de asistencias
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /asistencias/resumen-mensual:
 *   get:
 *     tags: [Asistencia]
 *     summary: Resumen mensual por grado/materia con % de cada estado
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: grado_id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: materia_id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: anio
 *         schema:
 *           type: integer
 *       - in: query
 *         name: mes
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Porcentajes por estado
 *       400:
 *         description: Parámetros inválidos
 */
router.get('/resumen-mensual', authRequired, controller.resumenMensual);

/**
 * @swagger
 * /asistencias/estudiante/{id}:
 *   get:
 *     tags: [Asistencia]
 *     summary: Resumen de asistencia de un estudiante por mes
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: anio
 *         schema:
 *           type: integer
 *       - in: query
 *         name: mes
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Porcentajes por estado
 */
router.get('/estudiante/:id', authRequired, controller.resumenEstudiante);

/**
 * @swagger
 * /asistencias/{id}:
 *   get:
 *     tags: [Asistencia]
 *     summary: Obtiene una asistencia por id (ADMIN/SECRETARIA)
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
 *         description: Asistencia encontrada
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.obtenerPorId);

/**
 * @swagger
 * /asistencias:
 *   post:
 *     tags: [Asistencia]
 *     summary: "Guarda asistencia masiva para una materia/fecha (ADMIN o profesor asignado). Estados: Presente, Tarde, Ausente, Justificado"
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - materia_id
 *               - fecha
 *               - registros
 *             properties:
 *               materia_id:
 *                 type: integer
 *               fecha:
 *                 type: string
 *                 format: date
 *               registros:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     estudiante_id:
 *                       type: integer
 *                     estado:
 *                       type: string
 *                       enum: [Presente, Tarde, Ausente, Justificado]
 *                     observaciones:
 *                       type: string
 *     responses:
 *       201:
 *         description: Asistencia guardada
 *       400:
 *         description: Estado inválido o estudiante inexistente
 *       403:
 *         description: Sin permisos
 */
router.post('/', authRequired, requireRole('ADMIN', 'PROFESOR'),
  [
    body('materia_id').isInt(),
    body('fecha').notEmpty().withMessage('fecha requerida'),
    body('registros').isArray({ min: 1 }).withMessage('Debe enviar registros'),
    validate,
  ],
  controller.crearMasivo);

/**
 * @swagger
 * /asistencias/{id}:
 *   put:
 *     tags: [Asistencia]
 *     summary: Actualiza una asistencia (ADMIN o profesor asignado a la materia)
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
 *             type: object
 *             properties:
 *               estado:
 *                 type: string
 *                 enum: [Presente, Tarde, Ausente, Justificado]
 *               observaciones:
 *                 type: string
 *     responses:
 *       200:
 *         description: Actualizada
 *       400:
 *         description: Estado inválido
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN', 'PROFESOR'), controller.actualizar);

/**
 * @swagger
 * /asistencias/{id}:
 *   delete:
 *     tags: [Asistencia]
 *     summary: Elimina una asistencia (ADMIN o profesor asignado)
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
 */
router.delete('/:id', authRequired, requireRole('ADMIN', 'PROFESOR'), controller.eliminar);

module.exports = router;
