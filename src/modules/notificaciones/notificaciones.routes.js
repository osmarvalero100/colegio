const router = require('express').Router();
const controller = require('./notificaciones.controller');
const { authRequired } = require('../../middlewares/auth');

/**
 * @swagger
 * /notificaciones:
 *   get:
 *     tags: [Notificaciones]
 *     summary: Notificaciones del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: leida
 *         schema:
 *           type: boolean
 *           description: Filtrar por leida=false para ver solo no leídas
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
 *         description: Lista de notificaciones
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /notificaciones/no-leidas/count:
 *   get:
 *     tags: [Notificaciones]
 *     summary: Cantidad de notificaciones no leídas del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Objeto con la cantidad de no leídas
 *       401:
 *         description: No autenticado
 */
router.get('/no-leidas/count', authRequired, controller.contarNoLeidas);

/**
 * @swagger
 * /notificaciones/leer-todas:
 *   patch:
 *     tags: [Notificaciones]
 *     summary: Marca todas las notificaciones del usuario como leídas
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Notificaciones marcadas
 *       401:
 *         description: No autenticado
 */
router.patch('/leer-todas', authRequired, controller.marcarTodasLeidas);

/**
 * @swagger
 * /notificaciones/{id}/leer:
 *   patch:
 *     tags: [Notificaciones]
 *     summary: Marca una notificación como leída (solo el dueño)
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
 *         description: Marcada como leída
 *       403:
 *         description: No es tu notificación
 *       404:
 *         description: No existe
 */
router.patch('/:id/leer', authRequired, controller.marcarLeida);

module.exports = router;
