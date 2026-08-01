const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

async function listar({ search = '', page = 1, limit = 100 }) {
  const offset = (page - 1) * limit;
  const where = search ? 'WHERE (nombre LIKE ? OR email LIKE ? OR telefono LIKE ?)' : '';
  const params = search ? [`%${search}%`, `%${search}%`, `%${search}%`] : [];
  const rows = await query(
    `SELECT t.*, (SELECT COUNT(*) FROM estudiantes e WHERE e.tutor_id = t.id) AS estudiantes_a_cargo
     FROM tutores t ${where} ORDER BY t.nombre LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(*) AS n FROM tutores t ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query('SELECT * FROM tutores WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Tutor no encontrado');
  return rows[0];
}

async function crear(data) {
  const { nombre, telefono, email } = data;
  if (!nombre || !telefono) throw new ApiError(400, 'VALIDATION_ERROR', 'nombre y telefono son requeridos');
  const result = await query('INSERT INTO tutores (nombre, telefono, email) VALUES (?,?,?)', [nombre, telefono, email || null]);
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { nombre, telefono, email } = data;
  await query('UPDATE tutores SET nombre = ?, telefono = ?, email = ? WHERE id = ?', [nombre, telefono, email || null, id]);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM tutores WHERE id = ?', [id]);
  return { id };
}

async function estudiantesDeTutor(tutorId) {
  return query(
    `SELECT e.id, e.nombre, e.apellido, e.fecha_nacimiento, e.email, e.telefono,
            g.grado, g.seccion, g.nivel, m.id AS matricula_id, m.estado AS matricula_estado
     FROM estudiantes e
     LEFT JOIN matriculas m ON m.estudiante_id = e.id AND m.estado IN ('Activa','Pendiente')
     LEFT JOIN grados g ON g.id = m.grado_id
     LEFT JOIN anios_lectivos a ON a.id = m.anio_lectivo_id AND a.estado = 'Activo'
     WHERE e.tutor_id = ?
     ORDER BY e.nombre, e.apellido`,
    [tutorId]
  );
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar, estudiantesDeTutor };
