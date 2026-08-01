const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./notas.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /notas:
 *   get:
 *     tags: [Notas]
 *     summary: Lista notas. ADMIN todo; SECRETARIA lectura; PROFESOR solo sus materias; ESTUDIANTE/TUTOR solo lo suyo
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
 *         name: periodo_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: grado_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: anio_lectivo_id
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de notas
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Sin acceso
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /notas/planilla:
 *   get:
 *     tags: [Notas]
 *     summary: Planilla de notas de un grado/materia/periodo con promedio por estudiante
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
 *         name: periodo_id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Planilla
 *       400:
 *         description: Parámetros inválidos
 */
router.get('/planilla', authRequired, controller.planilla);

/**
 * @swagger
 * /notas/promedio/estudiante/{id}:
 *   get:
 *     tags: [Notas]
 *     summary: Promedio por materia de un estudiante (pesado por porcentaje)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: anio_lectivo_id
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Promedios por materia
 *       403:
 *         description: Sin acceso
 */
router.get('/promedio/estudiante/:id', authRequired, controller.promedioEstudiante);

/**
 * @swagger
 * /notas/{id}:
 *   get:
 *     tags: [Notas]
 *     summary: Obtiene una nota por id (ADMIN/SECRETARIA)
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
 *         description: Nota encontrada
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.obtenerPorId);

/**
 * @swagger
 * /notas:
 *   post:
 *     tags: [Notas]
 *     summary: Crea una nota (ADMIN o profesor asignado a la materia). Rango 1.0–5.0; nota <3.0 genera notificación NOTA_BAJA
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Nota'
 *     responses:
 *       201:
 *         description: Nota creada
 *       400:
 *         description: Nota fuera de rango o referencias inválidas
 *       403:
 *         description: Sin permisos
 */
router.post('/', authRequired, requireRole('ADMIN', 'PROFESOR'),
  [
    body('estudiante_id').isInt(),
    body('materia_id').isInt(),
    body('periodo_id').isInt(),
    body('nota').isFloat({ min: 1.0, max: 5.0 }).withMessage('La nota debe estar entre 1.0 y 5.0'),
    validate,
  ],
  controller.crear);

/**
 * @swagger
 * /notas/{id}:
 *   put:
 *     tags: [Notas]
 *     summary: Actualiza una nota (ADMIN o profesor asignado a la materia)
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
 *             $ref: '#/components/schemas/Nota'
 *     responses:
 *       200:
 *         description: Actualizada
 *       400:
 *         description: Nota fuera de rango
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN', 'PROFESOR'), controller.actualizar);

/**
 * @swagger
 * /notas/{id}:
 *   delete:
 *     tags: [Notas]
 *     summary: Elimina una nota (ADMIN o profesor asignado a la materia)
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
 */
router.delete('/:id', authRequired, requireRole('ADMIN', 'PROFESOR'), controller.eliminar);

module.exports = router;
