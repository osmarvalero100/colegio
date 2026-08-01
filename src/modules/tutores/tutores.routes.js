const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./tutores.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /tutores:
 *   get:
 *     tags: [Tutores]
 *     summary: Lista tutores (ADMIN/SECRETARIA)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de tutores
 *       401:
 *         description: No autenticado
 *       403:
 *         description: Sin permisos
 */
router.get('/', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.listar);

/**
 * @swagger
 * /tutores/me/estudiantes:
 *   get:
 *     tags: [Tutores]
 *     summary: Estudiantes a cargo del tutor autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de estudiantes donde estudiantes.tutor_id = tutor del usuario
 *       403:
 *         description: El usuario no es un tutor
 */
router.get('/me/estudiantes', authRequired, controller.misEstudiantes);

/**
 * @swagger
 * /tutores/{id}:
 *   get:
 *     tags: [Tutores]
 *     summary: Obtiene un tutor por id (ADMIN/SECRETARIA)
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
 *         description: Tutor encontrado
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.obtenerPorId);

/**
 * @swagger
 * /tutores:
 *   post:
 *     tags: [Tutores]
 *     summary: Crea un tutor (ADMIN/SECRETARIA)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Tutor'
 *     responses:
 *       201:
 *         description: Creado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 */
router.post('/', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [body('nombre').trim().notEmpty(), body('telefono').trim().notEmpty(), validate],
  controller.crear);

/**
 * @swagger
 * /tutores/{id}:
 *   put:
 *     tags: [Tutores]
 *     summary: Actualiza un tutor (ADMIN/SECRETARIA)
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
 *             $ref: '#/components/schemas/Tutor'
 *     responses:
 *       200:
 *         description: Actualizado
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [body('nombre').trim().notEmpty(), body('telefono').trim().notEmpty(), validate],
  controller.actualizar);

/**
 * @swagger
 * /tutores/{id}:
 *   delete:
 *     tags: [Tutores]
 *     summary: Elimina un tutor (solo ADMIN)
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
