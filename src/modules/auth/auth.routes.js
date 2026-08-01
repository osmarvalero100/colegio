const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./auth.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Inicia sesión y devuelve un JWT
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *           example: { username: "admin", password: "Admin123!" }
 *     responses:
 *       200:
 *         description: Credenciales válidas. Devuelve el token y los datos del usuario.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       400:
 *         description: Datos inválidos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Credenciales incorrectas
 */
router.post(
  '/login',
  [
    body('username').trim().notEmpty().withMessage('El username es requerido'),
    body('password').notEmpty().withMessage('La contraseña es requerida'),
    validate,
  ],
  controller.login
);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     tags: [Auth]
 *     summary: Renueva el JWT usando un token vigente
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Nuevo token generado
 *       401:
 *         description: Token inválido o expirado
 */
router.post('/refresh', controller.refresh);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Datos del usuario autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Datos del usuario
 *       401:
 *         description: No autenticado
 */
router.get('/me', authRequired, controller.me);

module.exports = router;
