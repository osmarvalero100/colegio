const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./materias.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /materias:
 *   get:
 *     tags: [Materias]
 *     summary: Lista materias
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: conProfesores
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Lista de materias
 *       401:
 *         description: No autenticado
 */
router.get('/', authRequired, controller.listar);

/**
 * @swagger
 * /materias/{id}:
 *   get:
 *     tags: [Materias]
 *     summary: Obtiene una materia por id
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
 *         description: Materia encontrada
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, controller.obtenerPorId);

/**
 * @swagger
 * /materias:
 *   post:
 *     tags: [Materias]
 *     summary: Crea una materia (solo ADMIN)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Materia'
 *     responses:
 *       201:
 *         description: Creada
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Código duplicado
 */
router.post('/', authRequired, requireRole('ADMIN'), [body('nombre').trim().notEmpty().withMessage('nombre requerido'), validate], controller.crear);

/**
 * @swagger
 * /materias/{id}:
 *   put:
 *     tags: [Materias]
 *     summary: Actualiza una materia (solo ADMIN)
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
 *             $ref: '#/components/schemas/Materia'
 *     responses:
 *       200:
 *         description: Actualizada
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN'), [body('nombre').trim().notEmpty(), validate], controller.actualizar);

/**
 * @swagger
 * /materias/{id}:
 *   delete:
 *     tags: [Materias]
 *     summary: Elimina una materia (solo ADMIN)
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
 *       409:
 *         description: En uso
 */
router.delete('/:id', authRequired, requireRole('ADMIN'), controller.eliminar);

/**
 * @swagger
 * /materias/{id}/profesores:
 *   put:
 *     tags: [Materias]
 *     summary: Reemplaza los profesores asignados a una materia (solo ADMIN/SECRETARIA)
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
 *               profesor_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       200:
 *         description: Materia con profesores
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 */
router.put('/:id/profesores', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.asignarProfesores);

module.exports = router;
