const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./matriculas.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /matriculas:
 *   get:
 *     tags: [Matrículas]
 *     summary: Lista matrículas (ADMIN/SECRETARIA; ESTUDIANTE y TUTOR ven solo lo suyo)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: anio_lectivo_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: grado_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: estado
 *         schema:
 *           type: string
 *           enum: [Activa, Pendiente, Retirada]
 *       - in: query
 *         name: estudiante_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Lista de matrículas
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /matriculas/{id}:
 *   get:
 *     tags: [Matrículas]
 *     summary: Obtiene una matrícula por id (ADMIN/SECRETARIA)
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
 *         description: Matrícula encontrada
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.obtenerPorId);

/**
 * @swagger
 * /matriculas:
 *   post:
 *     tags: [Matrículas]
 *     summary: Crea una matrícula (ADMIN/SECRETARIA). Valida duplicados por año y capacidad del grado
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Matricula'
 *     responses:
 *       201:
 *         description: Matrícula creada
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Matrícula duplicada o capacidad completa
 */
router.post('/', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [
    body('estudiante_id').isInt().withMessage('estudiante_id requerido'),
    body('grado_id').isInt().withMessage('grado_id requerido'),
    validate,
  ],
  controller.crear);

/**
 * @swagger
 * /matriculas/{id}/estado:
 *   patch:
 *     tags: [Matrículas]
 *     summary: Cambia el estado de una matrícula. SECRETARIA solo Pendiente→Activa→Retirada; ADMIN cualquier transición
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
 *                 enum: [Pendiente, Activa, Retirada]
 *     responses:
 *       200:
 *         description: Estado actualizado
 *       400:
 *         description: Transición no permitida
 *       403:
 *         description: Sin permisos
 *       404:
 *         description: No existe
 */
router.patch('/:id/estado', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [body('estado').isIn(['Pendiente', 'Activa', 'Retirada']).withMessage('estado requerido'), validate],
  controller.cambiarEstado);

/**
 * @swagger
 * /matriculas/{id}:
 *   put:
 *     tags: [Matrículas]
 *     summary: Actualiza grado/fecha de una matrícula (ADMIN/SECRETARIA)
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
 *               grado_id:
 *                 type: integer
 *               fecha_matricula:
 *                 type: string
 *                 format: date
 *     responses:
 *       200:
 *         description: Actualizada
 *       400:
 *         description: Grado inexistente
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.actualizar);

/**
 * @swagger
 * /matriculas/{id}:
 *   delete:
 *     tags: [Matrículas]
 *     summary: Elimina una matrícula (solo ADMIN)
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
router.delete('/:id', authRequired, requireRole('ADMIN'), controller.eliminar);

module.exports = router;
