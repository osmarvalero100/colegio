const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');
const { obtenerAnioActivo } = require('../../utils/academico');

async function listar({ search = '', especialidad_id, materia_id, page = 1, limit = 100 }) {
  const offset = (page - 1) * limit;
  const condiciones = [];
  const params = [];
  if (search) {
    condiciones.push('(p.nombre LIKE ? OR p.apellido LIKE ? OR p.email LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  if (especialidad_id) { condiciones.push('p.especialidad_id = ?'); params.push(especialidad_id); }
  if (materia_id) {
    condiciones.push('EXISTS (SELECT 1 FROM materias_profesores mp WHERE mp.profesor_id = p.id AND mp.materia_id = ?)');
    params.push(materia_id);
  }
  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const rows = await query(
    `SELECT p.*, e.nombre AS especialidad,
       (SELECT COUNT(*) FROM materias_profesores mp WHERE mp.profesor_id = p.id) AS materias_asignadas
     FROM profesores p JOIN especialidades e ON e.id = p.especialidad_id
     ${where} ORDER BY p.apellido, p.nombre LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(*) AS n FROM profesores p ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(
    `SELECT p.*, e.nombre AS especialidad FROM profesores p
     JOIN especialidades e ON e.id = p.especialidad_id WHERE p.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Profesor no encontrado');
  const profesor = rows[0];
  profesor.materias = await query(
    `SELECT ma.id, ma.nombre, ma.codigo FROM materias_profesores mp
     JOIN materias ma ON ma.id = mp.materia_id WHERE mp.profesor_id = ? ORDER BY ma.nombre`,
    [id]
  );
  return profesor;
}

async function crear(data) {
  const { nombre, apellido, email, telefono, especialidad_id } = data;
  const [esp] = await query('SELECT id FROM especialidades WHERE id = ?', [especialidad_id]);
  if (!esp) throw new ApiError(400, 'INVALID_REFERENCE', 'La especialidad no existe');
  const result = await query('INSERT INTO profesores (nombre, apellido, email, telefono, especialidad_id) VALUES (?,?,?,?,?)',
    [nombre, apellido, email || null, telefono || null, especialidad_id]);
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { nombre, apellido, email, telefono, especialidad_id } = data;
  await query('UPDATE profesores SET nombre = ?, apellido = ?, email = ?, telefono = ?, especialidad_id = ? WHERE id = ?',
    [nombre, apellido, email || null, telefono || null, especialidad_id, id]);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM profesores WHERE id = ?', [id]);
  return { id };
}

async function asignarMaterias(profesorId, materiaIds) {
  await obtenerPorId(profesorId);
  const ids = Array.isArray(materiaIds) ? [...new Set(materiaIds.map(Number))] : [];
  if (ids.length) {
    const count = await query('SELECT COUNT(*) AS n FROM materias WHERE id IN (?)', [ids]);
    if (count[0].n !== ids.length) throw new ApiError(400, 'INVALID_REFERENCE', 'Una o más materias no existen');
  }
  await query('DELETE FROM materias_profesores WHERE profesor_id = ?', [profesorId]);
  for (const mid of ids) {
    try {
      await query('INSERT INTO materias_profesores (materia_id, profesor_id) VALUES (?,?)', [mid, profesorId]);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') continue;
      throw err;
    }
  }
  return obtenerPorId(profesorId);
}

async function materiasDeProfesor(profesorId, anioLectivoId) {
  return query(
    `SELECT DISTINCT ma.id, ma.nombre, ma.codigo, g.id AS grado_id, g.grado, g.seccion
     FROM materias_profesores mp
     JOIN materias ma ON ma.id = mp.materia_id
     LEFT JOIN horarios h ON h.materia_id = ma.id AND h.profesor_id = mp.profesor_id AND (? IS NULL OR h.anio_lectivo_id = ?)
     LEFT JOIN grados g ON g.id = h.grado_id
     WHERE mp.profesor_id = ?
     ORDER BY ma.nombre, g.grado`,
    [anioLectivoId ?? null, anioLectivoId ?? null, profesorId]
  );
}

async function horarioDeProfesor(profesorId, anioLectivoId) {
  const anioId = anioLectivoId || (await obtenerAnioActivo())?.id;
  return query(
    `SELECT h.*, ma.nombre AS materia_nombre, g.grado, g.seccion
     FROM horarios h
     JOIN materias ma ON ma.id = h.materia_id
     JOIN grados g ON g.id = h.grado_id
     WHERE h.profesor_id = ? AND (? IS NULL OR h.anio_lectivo_id = ?)
     ORDER BY FIELD(h.dia,'Lunes','Martes','Miércoles','Jueves','Viernes'), h.hora_inicio`,
    [profesorId, anioId ?? null, anioId ?? null]
  );
}

async function estudiantesDeProfesor(profesorId, anioLectivoId) {
  const anioId = anioLectivoId || (await obtenerAnioActivo())?.id;
  if (!anioId) return [];
  return query(
    `SELECT DISTINCT e.id, e.nombre, e.apellido, e.email, e.telefono,
            g.grado, g.seccion, g.nivel, m.id AS matricula_id, m.estado AS matricula_estado
     FROM estudiantes e
     JOIN matriculas m ON m.estudiante_id = e.id AND m.anio_lectivo_id = ? AND m.estado IN ('Activa','Pendiente')
     JOIN grados g ON g.id = m.grado_id
     JOIN horarios h ON h.grado_id = g.id AND h.anio_lectivo_id = ? AND h.profesor_id = ?
     ORDER BY g.grado, g.seccion, e.apellido, e.nombre`,
    [anioId, anioId, profesorId]
  );
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar, asignarMaterias, materiasDeProfesor, horarioDeProfesor, estudiantesDeProfesor };
