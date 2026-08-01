const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./grados.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /grados:
 *   get:
 *     tags: [Grados]
 *     summary: Lista grados con su ocupación en el año activo
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de grados
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /grados/{id}:
 *   get:
 *     tags: [Grados]
 *     summary: Obtiene un grado por id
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
 *         description: Grado encontrado
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, controller.obtenerPorId);

/**
 * @swagger
 * /grados:
 *   post:
 *     tags: [Grados]
 *     summary: Crea un grado (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Grado'
 *     responses:
 *       201:
 *         description: Creado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Grado-sección duplicado
 */
router.post('/', authRequired, requireRole('ADMIN'),
  [body('grado').trim().notEmpty().withMessage('grado requerido'), body('seccion').trim().notEmpty().withMessage('seccion requerida'), validate],
  controller.crear);

/**
 * @swagger
 * /grados/{id}:
 *   put:
 *     tags: [Grados]
 *     summary: Actualiza un grado (solo ADMIN)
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
 *             $ref: '#/components/schemas/Grado'
 *     responses:
 *       200:
 *         description: Actualizado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN'),
  [body('grado').trim().notEmpty(), body('seccion').trim().notEmpty(), validate],
  controller.actualizar);

/**
 * @swagger
 * /grados/{id}:
 *   delete:
 *     tags: [Grados]
 *     summary: Elimina un grado (solo ADMIN)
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
 *       409:
 *         description: En uso
 */
router.delete('/:id', authRequired, requireRole('ADMIN'), controller.eliminar);

module.exports = router;
