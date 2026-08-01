const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./aniosLectivos.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /anios-lectivos:
 *   get:
 *     tags: [Años Lectivos]
 *     summary: Lista años lectivos
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de años lectivos
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /anios-lectivos/{id}:
 *   get:
 *     tags: [Años Lectivos]
 *     summary: Obtiene un año lectivo por id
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
 *         description: Año lectivo encontrado
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, controller.obtenerPorId);

/**
 * @swagger
 * /anios-lectivos:
 *   post:
 *     tags: [Años Lectivos]
 *     summary: Crea un año lectivo (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AnioLectivo'
 *     responses:
 *       201:
 *         description: Creado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Año duplicado
 */
router.post('/', authRequired, requireRole('ADMIN'), [body('anio').isInt({ min: 1900, max: 2200 }).withMessage('anio requerido'), validate], controller.crear);

/**
 * @swagger
 * /anios-lectivos/{id}:
 *   put:
 *     tags: [Años Lectivos]
 *     summary: Actualiza un año lectivo (solo ADMIN)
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
 *             $ref: '#/components/schemas/AnioLectivo'
 *     responses:
 *       200:
 *         description: Actualizado
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN'), [body('anio').isInt({ min: 1900, max: 2200 }), validate], controller.actualizar);

/**
 * @swagger
 * /anios-lectivos/{id}/estado:
 *   patch:
 *     tags: [Años Lectivos]
 *     summary: Abre o cierra un año lectivo (solo ADMIN)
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
 *                 enum: [Activo, Cerrado]
 *     responses:
 *       200:
 *         description: Estado actualizado
 *       400:
 *         description: Estado inválido
 *       403:
 *         description: Sin permisos
 */
router.patch('/:id/estado', authRequired, requireRole('ADMIN'), [body('estado').isIn(['Activo', 'Cerrado']).withMessage('estado requerido'), validate], controller.cambiarEstado);

/**
 * @swagger
 * /anios-lectivos/{id}:
 *   delete:
 *     tags: [Años Lectivos]
 *     summary: Elimina un año lectivo (solo ADMIN)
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
