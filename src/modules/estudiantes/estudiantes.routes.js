const router = require('express').Router();
const { body } = require('express-validator');
const controller = require('./estudiantes.controller');
const { validate } = require('../../middlewares/validate');
const { authRequired } = require('../../middlewares/auth');
const { requireRole } = require('../../middlewares/requireRole');

/**
 * @swagger
 * /estudiantes:
 *   get:
 *     tags: [Estudiantes]
 *     summary: Lista estudiantes con filtros y paginación (ADMIN/SECRETARIA)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: tutor_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: grado_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: anio_lectivo_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: estado_matricula
 *         schema:
 *           type: string
 *           enum: [Activa, Pendiente, Retirada]
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *     responses:
 *       200:
 *         description: Lista de estudiantes
 *       403:
 *         description: Sin permisos
 */
router.get('/', authRequired, requireRole('ADMIN', 'SECRETARIA'), controller.listar);

/**
 * @swagger
 * /estudiantes/{id}:
 *   get:
 *     tags: [Estudiantes]
 *     summary: Obtiene un estudiante por id (ADMIN/SECRETARIA; PROFESOR/ESTUDIANTE/TUTOR solo si tiene acceso)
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
 *         description: Estudiante encontrado
 *       403:
 *         description: Sin acceso
 *       404:
 *         description: No existe
 */
router.get('/:id', authRequired, controller.obtenerPorId);

/**
 * @swagger
 * /estudiantes/{id}/ficha:
 *   get:
 *     tags: [Estudiantes]
 *     summary: "Ficha completa del estudiante (carné: matrícula actual, tutor, promedios por materia)"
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
 *         description: Ficha del estudiante
 *       403:
 *         description: Sin acceso
 *       404:
 *         description: No existe
 */
router.get('/:id/ficha', authRequired, controller.ficha);

/**
 * @swagger
 * /estudiantes:
 *   post:
 *     tags: [Estudiantes]
 *     summary: Crea un estudiante. Si no se envía tutor_id, crea el tutor en la misma operación (ADMIN/SECRETARIA)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: '#/components/schemas/Estudiante'
 *               - type: object
 *                 properties:
 *                   tutor:
 *                     type: object
 *                     properties:
 *                       nombre:
 *                         type: string
 *                       telefono:
 *                         type: string
 *                       email:
 *                         type: string
 *           examples:
 *             conTutorExistente:
 *               summary: Tutor ya existe
 *               value:
 *                 nombre: Sofía
 *                 apellido: Martínez
 *                 tutor_id: 1
 *             creandoTutor:
 *               summary: Crea tutor y estudiante
 *               value:
 *                 nombre: Sofía
 *                 apellido: Martínez
 *                 tutor:
 *                   nombre: Patricia Ruiz
 *                   telefono: "3014458820"
 *     responses:
 *       201:
 *         description: Estudiante creado
 *       400:
 *         description: Datos inválidos o tutor inexistente
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Email duplicado
 */
router.post('/', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [body('nombre').trim().notEmpty().withMessage('nombre requerido'), body('apellido').trim().notEmpty().withMessage('apellido requerido'), validate],
  controller.crear);

/**
 * @swagger
 * /estudiantes/{id}:
 *   put:
 *     tags: [Estudiantes]
 *     summary: Actualiza un estudiante (ADMIN/SECRETARIA)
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
 *             $ref: '#/components/schemas/Estudiante'
 *     responses:
 *       200:
 *         description: Actualizado
 *       400:
 *         description: Datos inválidos
 *       403:
 *         description: Sin permisos
 *       409:
 *         description: Email duplicado
 */
router.put('/:id', authRequired, requireRole('ADMIN', 'SECRETARIA'),
  [body('nombre').trim().notEmpty(), body('apellido').trim().notEmpty(), validate],
  controller.actualizar);

/**
 * @swagger
 * /estudiantes/{id}:
 *   delete:
 *     tags: [Estudiantes]
 *     summary: Elimina un estudiante (solo ADMIN)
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
