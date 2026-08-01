const { query, getConnection } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');
const { obtenerAnioActivo } = require('../../utils/academico');

const CAMPOS = 'e.id, e.nombre, e.apellido, e.fecha_nacimiento, e.direccion, e.telefono, e.email, e.tutor_id';

async function listar({ search = '', tutor_id, grado_id, anio_lectivo_id, estado_matricula, page = 1, limit = 50 }) {
  const anioId = anio_lectivo_id || (await obtenerAnioActivo())?.id;
  const condiciones = [];
  const params = [];
  if (search) {
    condiciones.push('(e.nombre LIKE ? OR e.apellido LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (tutor_id) { condiciones.push('e.tutor_id = ?'); params.push(tutor_id); }
  if (grado_id) { condiciones.push('m.grado_id = ?'); params.push(grado_id); }
  if (anioId) { condiciones.push('m.anio_lectivo_id = ?'); params.push(anioId); }
  if (estado_matricula) { condiciones.push('m.estado = ?'); params.push(estado_matricula); }
  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const offset = (page - 1) * limit;
  const base = `FROM estudiantes e
    LEFT JOIN matriculas m ON m.estudiante_id = e.id
    LEFT JOIN grados g ON g.id = m.grado_id
    LEFT JOIN tutores t ON t.id = e.tutor_id
    ${where}`;
  const rows = await query(
    `SELECT ${CAMPOS}, t.nombre AS tutor_nombre, t.telefono AS tutor_telefono,
            m.grado_id, g.grado AS grado_nombre, g.seccion, m.estado AS matricula_estado
     ${base}
     GROUP BY e.id, t.nombre, t.telefono, m.grado_id, g.grado, g.seccion, m.estado ORDER BY e.apellido, e.nombre LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(DISTINCT e.id) AS n ${base}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(
    `SELECT ${CAMPOS}, t.nombre AS tutor_nombre, t.telefono AS tutor_telefono, t.email AS tutor_email
     FROM estudiantes e JOIN tutores t ON t.id = e.tutor_id WHERE e.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Estudiante no encontrado');
  return rows[0];
}

async function obtenerMatriculaActual(id) {
  const anio = await obtenerAnioActivo();
  if (!anio) return null;
  const rows = await query(
    `SELECT m.*, g.grado, g.seccion, g.nivel FROM matriculas m
     JOIN grados g ON g.id = m.grado_id
     WHERE m.estudiante_id = ? AND m.anio_lectivo_id = ? AND m.estado IN ('Activa','Pendiente')`,
    [id, anio.id]
  );
  return rows[0] || null;
}

async function ficha(id) {
  const estudiante = await obtenerPorId(id);
  const matricula = await obtenerMatriculaActual(id);
  const promedios = await query(
    `SELECT n.materia_id, ma.nombre AS materia_nombre, ma.codigo AS materia_codigo,
            ROUND(SUM(n.nota * n.porcentaje) / NULLIF(SUM(n.porcentaje),0), 2) AS promedio
     FROM notas n
     JOIN materias ma ON ma.id = n.materia_id
     JOIN periodos_academicos p ON p.id = n.periodo_id
     JOIN anios_lectivos a ON a.id = p.anio_lectivo_id AND a.estado = 'Activo'
     WHERE n.estudiante_id = ?
     GROUP BY n.materia_id, ma.nombre, ma.codigo
     ORDER BY ma.nombre`,
    [id]
  );
  return { ...estudiante, matricula, promedios };
}

async function crear(data) {
  const { nombre, apellido, fecha_nacimiento, direccion, telefono, email, tutor_id, tutor } = data;
  if (!nombre || !apellido) throw new ApiError(400, 'VALIDATION_ERROR', 'nombre y apellido son requeridos');
  if (email) {
    const [dup] = await query('SELECT id FROM estudiantes WHERE email = ?', [email]);
    if (dup) throw new ApiError(409, 'EMAIL_DUPLICADO', 'Ya existe un estudiante con ese email');
  }
  const conn = await getConnection();
  try {
    await conn.beginTransaction();
    let tutorId = tutor_id;
    if (!tutorId) {
      if (!tutor || !tutor.nombre || !tutor.telefono) {
        throw new ApiError(400, 'TUTOR_REQUERIDO', 'Debe enviar un tutor_id válido o los datos del tutor (nombre y telefono)');
      }
      const [tRes] = await conn.query('INSERT INTO tutores (nombre, telefono, email) VALUES (?,?,?)',
        [tutor.nombre, tutor.telefono, tutor.email || null]);
      tutorId = tRes.insertId;
    } else {
      const [tExisteRows] = await conn.query('SELECT id FROM tutores WHERE id = ?', [tutorId]);
      if (!tExisteRows[0]) throw new ApiError(400, 'INVALID_REFERENCE', 'El tutor no existe');
    }
    const [result] = await conn.query(
      'INSERT INTO estudiantes (nombre, apellido, fecha_nacimiento, direccion, telefono, email, tutor_id) VALUES (?,?,?,?,?,?,?)',
      [nombre, apellido, fecha_nacimiento || null, direccion || null, telefono || null, email || null, tutorId]
    );
    await conn.commit();
    return obtenerPorId(result.insertId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { nombre, apellido, fecha_nacimiento, direccion, telefono, email, tutor_id } = data;
  if (email) {
    const [dup] = await query('SELECT id FROM estudiantes WHERE email = ? AND id <> ?', [email, id]);
    if (dup) throw new ApiError(409, 'EMAIL_DUPLICADO', 'Ya existe un estudiante con ese email');
  }
  if (tutor_id) {
    const [t] = await query('SELECT id FROM tutores WHERE id = ?', [tutor_id]);
    if (!t) throw new ApiError(400, 'INVALID_REFERENCE', 'El tutor no existe');
  }
  await query(
    'UPDATE estudiantes SET nombre = ?, apellido = ?, fecha_nacimiento = ?, direccion = ?, telefono = ?, email = ?, tutor_id = ? WHERE id = ?',
    [nombre, apellido, fecha_nacimiento || null, direccion || null, telefono || null, email || null, tutor_id, id]
  );
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM estudiantes WHERE id = ?', [id]);
  return { id };
}

async function puedeVerEstudiante(user, estudianteId) {
  if (user.rolCodigo === 'ADMIN' || user.rolCodigo === 'SECRETARIA') return true;
  if (user.rolCodigo === 'ESTUDIANTE') {
    const [row] = await query('SELECT id FROM estudiantes WHERE id = ?', [estudianteId]);
    return user.personType === 'estudiante' && user.personId === Number(estudianteId) && !!row;
  }
  if (user.rolCodigo === 'TUTOR') {
    const [row] = await query('SELECT id FROM estudiantes WHERE id = ? AND tutor_id = ?', [estudianteId, user.personId]);
    return !!row;
  }
  if (user.rolCodigo === 'PROFESOR') {
    const [row] = await query(
      `SELECT DISTINCT e.id FROM estudiantes e
       JOIN matriculas m ON m.estudiante_id = e.id AND m.estado IN ('Activa','Pendiente')
       JOIN horarios h ON h.grado_id = m.grado_id AND h.anio_lectivo_id = m.anio_lectivo_id
       WHERE e.id = ? AND h.profesor_id = ?`,
      [estudianteId, user.personId]
    );
    return !!row;
  }
  return false;
}

module.exports = { listar, obtenerPorId, obtenerMatriculaActual, ficha, crear, actualizar, eliminar, puedeVerEstudiante };
