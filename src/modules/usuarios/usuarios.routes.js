const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./usuarios.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /usuarios:
 *   get:
 *     tags: [Usuarios]
 *     summary: Lista usuarios (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de usuarios (sin contraseñas)
 *       403:
 *         description: Sin permisos
 */
router.get('/', authRequired, requireRole('ADMIN'), controller.listar);

/**
 * @swagger
 * /usuarios/{id}:
 *   get:
 *     tags: [Usuarios]
 *     summary: Obtiene un usuario por id (solo ADMIN)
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
 *         description: Usuario encontrado
 *       403:
 *         description: Sin permisos
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, requireRole('ADMIN'), controller.obtenerPorId);

/**
 * @swagger
 * /usuarios:
 *   post:
 *     tags: [Usuarios]
 *     summary: Crea un usuario vinculado a exactamente una persona (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: '#/components/schemas/Usuario'
 *               - type: object
 *                 properties:
 *                   persona:
 *                     type: object
 *                     description: Datos para crear personal_administrativo si el rol es ADMIN/SECRETARIA
 *                     properties:
 *                       nombre:
 *                         type: string
 *                       apellido:
 *                         type: string
 *                       email:
 *                         type: string
 *                       telefono:
 *                         type: string
 *                       cargo:
 *                         type: string
 *           examples:
 *             admin:
 *               summary: Usuario admin
 *               value:
 *                 username: admin2
 *                 password: Clave123
 *                 rol_id: 1
 *                 persona:
 *                   nombre: Rector
 *                   apellido: Principal
 *                   cargo: Rectoría
 *             profesor:
 *               summary: Usuario profesor
 *               value:
 *                 username: prof
 *                 password: Clave123
 *                 rol_id: 3
 *                 profesor_id: 1
 *             estudiante:
 *               summary: Usuario estudiante
 *               value:
 *                 username: est
 *                 password: Clave123
 *                 rol_id: 4
 *                 estudiante_id: 1
 *     responses:
 *       201:
 *         description: Usuario creado
 *       400:
 *         description: Datos inválidos o persona inexistente
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Username duplicado
 */
router.post('/', authRequired, requireRole('ADMIN'),
  [
    body('username').trim().notEmpty().withMessage('username requerido'),
    body('password').isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres'),
    body('rol_id').isInt().withMessage('rol_id requerido'),
    validate,
  ],
  controller.crear);

/**
 * @swagger
 * /usuarios/{id}:
 *   put:
 *     tags: [Usuarios]
 *     summary: Actualiza username, rol o contraseña de un usuario (solo ADMIN)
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
 *               username:
 *                 type: string
 *               rol_id:
 *                 type: integer
 *               password:
 *                 type: string
 *                 description: Nueva contraseña (mínimo 6 caracteres)
 *     responses:
 *       200:
 *         description: Usuario actualizado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Username duplicado
 */
router.put('/:id', authRequired, requireRole('ADMIN'), controller.actualizar);

/**
 * @swagger
 * /usuarios/{id}:
 *   delete:
 *     tags: [Usuarios]
 *     summary: Elimina un usuario (solo ADMIN)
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
