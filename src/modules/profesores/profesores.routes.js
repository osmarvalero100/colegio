const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./profesores.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /profesores:
 *   get:
 *     tags: [Profesores]
 *     summary: Lista profesores (ADMIN/SECRETARIA)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de profesores
 *       403:
 *         description: Sin permisos
 */
router.get('/', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.listar);

/**
 * @swagger
 * /profesores/me/materias:
 *   get:
 *     tags: [Profesores]
 *     summary: Materias del profesor autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Materias con grados asociados
 *       403:
 *         description: No es profesor
 */
router.get('/me/materias', authRequired, controller.meMaterias);

/**
 * @swagger
 * /profesores/me/horario:
 *   get:
 *     tags: [Profesores]
 *     summary: Horario del profesor autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Clases del profesor
 *       403:
 *         description: No es profesor
 */
router.get('/me/horario', authRequired, controller.meHorario);

/**
 * @swagger
 * /profesores/me/estudiantes:
 *   get:
 *     tags: [Profesores]
 *     summary: Estudiantes de los grados donde el profesor dicta clase
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de estudiantes
 *       403:
 *         description: No es profesor
 */
router.get('/me/estudiantes', authRequired, controller.meEstudiantes);

/**
 * @swagger
 * /profesores/{id}:
 *   get:
 *     tags: [Profesores]
 *     summary: Obtiene un profesor por id (ADMIN/SECRETARIA)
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
 *         description: Profesor encontrado
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.obtenerPorId);

/**
 * @swagger
 * /profesores:
 *   post:
 *     tags: [Profesores]
 *     summary: Crea un profesor (ADMIN/SECRETARIA)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Profesor'
 *     responses:
 *       201:
 *         description: Creado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 */
router.post('/', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [body('nombre').trim().notEmpty(), body('apellido').trim().notEmpty(), body('especialidad_id').isInt(), validate],
  controller.crear);

/**
 * @swagger
 * /profesores/{id}:
 *   put:
 *     tags: [Profesores]
 *     summary: Actualiza un profesor (ADMIN/SECRETARIA; la secretaría solo edita contacto)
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
 *             $ref: '#/components/schemas/Profesor'
 *     responses:
 *       200:
 *         description: Actualizado
 *       403:
 *         description: Sin permisos
 */
router.put('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [body('nombre').trim().notEmpty(), body('apellido').trim().notEmpty(), body('especialidad_id').isInt(), validate],
  controller.actualizar);

/**
 * @swagger
 * /profesores/{id}:
 *   delete:
 *     tags: [Profesores]
 *     summary: Elimina un profesor (solo ADMIN)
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

/**
 * @swagger
 * /profesores/{id}/materias:
 *   put:
 *     tags: [Profesores]
 *     summary: Reemplaza las materias asignadas al profesor (ADMIN/SECRETARIA)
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
 *               materia_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       200:
 *         description: Profesor con materias
 *       400:
 *         description: Materia inexistente
 *       403:
 *         description: Sin permisos
 */
router.put('/:id/materias', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.asignarMaterias);

module.exports = router;
