const router = require('express').Router();
const controller = require('./roles.controller');
const { authRequired } = require('../../middlewares/auth');

/**
 * @swagger
 * /roles:
 *   get:
 *     tags: [Roles]
 *     summary: Lista los roles del sistema
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de roles
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

module.exports = router;
