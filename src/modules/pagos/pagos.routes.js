const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./pagos.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /pagos:
 *   get:
 *     tags: [Pagos]
 *     summary: Lista pagos. ADMIN/SECRETARIA todo; TUTOR solo los de sus hijos; ESTUDIANTE no accede
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: estudiante_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: estado
 *         schema:
 *           type: string
 *           enum: [Pagado, Pendiente, Vencido]
 *       - in: query
 *         name: concepto_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: periodo_referencia
 *         schema:
 *           type: string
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
 *         description: Lista de pagos
 *       403:
 *         description: Sin permisos
 */
router.get('/', authRequired, requireRole('ADMIN', 'SECRETARIA', 'TUTOR'), controller.listar);

/**
 * @swagger
 * /pagos/resumen:
 *   get:
 *     tags: [Pagos]
 *     summary: Resumen de recaudado, pendiente y vencido por mes (ADMIN/SECRETARIA)
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *         description: Resumen de pagos
 *       403:
 *         description: Sin permisos
 */
router.get('/resumen', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.resumen);

/**
 * @swagger
 * /pagos/{id}:
 *   get:
 *     tags: [Pagos]
 *     summary: Obtiene un pago por id (ADMIN/SECRETARIA)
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
 *         description: Pago encontrado
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.obtenerPorId);

/**
 * @swagger
 * /pagos:
 *   post:
 *     tags: [Pagos]
 *     summary: Genera un cobro (ADMIN/SECRETARIA). El monto por defecto se sugiere desde conceptos_pago.monto_sugerido
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: '#/components/schemas/Pago'
 *               - type: object
 *                 description: El campo estado es calculado por el servidor, no se recibe
 *     responses:
 *       201:
 *         description: Cobro generado
 *       400:
 *         description: Datos inválidos o monto no definido
 *       403:
 *         description: Sin permisos
 */
router.post('/', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [
    body('estudiante_id').isInt().withMessage('estudiante_id requerido'),
    body('concepto_id').isInt().withMessage('concepto_id requerido'),
    validate,
  ],
  controller.crear);

/**
 * @swagger
 * /pagos/{id}/pagar:
 *   post:
 *     tags: [Pagos]
 *     summary: Registra el pago de un cobro (ADMIN/SECRETARIA). El estado pasa a Pagado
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
 *               fecha_pago:
 *                 type: string
 *                 format: date
 *               metodo_pago:
 *                 type: string
 *                 enum: [Efectivo, Tarjeta, Transferencia, Cheque]
 *     responses:
 *       200:
 *         description: Pago registrado
 *       400:
 *         description: Ya pagado
 *       403:
 *         description: Sin permisos
 */
router.post('/:id/pagar', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.pagar);

/**
 * @swagger
 * /pagos/{id}:
 *   put:
 *     tags: [Pagos]
 *     summary: Actualiza un pago (ADMIN/SECRETARIA). El estado se recalcula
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
 *             $ref: '#/components/schemas/Pago'
 *     responses:
 *       200:
 *         description: Actualizado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.actualizar);

/**
 * @swagger
 * /pagos/{id}:
 *   delete:
 *     tags: [Pagos]
 *     summary: Elimina un pago (solo ADMIN)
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
router.delete('/:id', authRequired, requireRole('ADMIN'), controller.eliminar);

module.exports = router;
