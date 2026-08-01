const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./conceptosPago.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /conceptos-pago:
 *   get:
 *     tags: [Conceptos de Pago]
 *     summary: Lista conceptos de pago
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de conceptos
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /conceptos-pago/{id}:
 *   get:
 *     tags: [Conceptos de Pago]
 *     summary: Obtiene un concepto por id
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
 *         description: Concepto encontrado
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, controller.obtenerPorId);

/**
 * @swagger
 * /conceptos-pago:
 *   post:
 *     tags: [Conceptos de Pago]
 *     summary: Crea un concepto de pago (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ConceptoPago'
 *     responses:
 *       201:
 *         description: Creado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 */
router.post('/', authRequired, requireRole('ADMIN'), [body('nombre').trim().notEmpty().withMessage('nombre requerido'), validate], controller.crear);

/**
 * @swagger
 * /conceptos-pago/{id}:
 *   put:
 *     tags: [Conceptos de Pago]
 *     summary: Actualiza un concepto de pago (solo ADMIN)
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
 *             $ref: '#/components/schemas/ConceptoPago'
 *     responses:
 *       200:
 *         description: Actualizado
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN'), [body('nombre').trim().notEmpty(), validate], controller.actualizar);

/**
 * @swagger
 * /conceptos-pago/{id}:
 *   delete:
 *     tags: [Conceptos de Pago]
 *     summary: Elimina un concepto de pago (solo ADMIN)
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
