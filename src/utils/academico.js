const { query, run } = require('../config/db');

async function obtenerAnioActivo(conn) {
  const rows = await run(conn, "SELECT * FROM anios_lectivos WHERE estado = 'Activo' ORDER BY anio DESC LIMIT 1");
  return rows[0] || null;
}

async function obtenerPeriodosDeAnio(anioLectivoId, conn) {
  return run(conn, 'SELECT * FROM periodos_academicos WHERE anio_lectivo_id = ? ORDER BY numero', [anioLectivoId]);
}

async function obtenerRolPorCodigo(codigo) {
  const rows = await query('SELECT * FROM roles WHERE codigo = ?', [codigo]);
  return rows[0] || null;
}

async function obtenerUsuarioPorPersona({ estudianteId, profesorId, personalAdministrativoId, tutorId }) {
  const rows = await query(
    `SELECT * FROM usuarios
     WHERE (? IS NULL OR estudiante_id = ?)
       AND (? IS NULL OR profesor_id = ?)
       AND (? IS NULL OR personal_administrativo_id = ?)
       AND (? IS NULL OR tutor_id = ?)`,
    [estudianteId ?? null, estudianteId ?? null,
     profesorId ?? null, profesorId ?? null,
     personalAdministrativoId ?? null, personalAdministrativoId ?? null,
     tutorId ?? null, tutorId ?? null]
  );
  return rows[0] || null;
}

async function obtenerUsuariosPorRol(codigo, conn) {
  return run(
    conn,
    `SELECT u.* FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE r.codigo = ?`,
    [codigo]
  );
}

async function puedeVerEstudiante(user, estudianteId) {
  if (user.rolCodigo === 'ADMIN' || user.rolCodigo === 'SECRETARIA') return true;
  const id = Number(estudianteId);
  if (!id) return false;
  if (user.rolCodigo === 'ESTUDIANTE') {
    return user.personType === 'estudiante' && user.personId === id;
  }
  if (user.rolCodigo === 'TUTOR') {
    const rows = await query('SELECT id FROM estudiantes WHERE id = ? AND tutor_id = ?', [id, user.personId]);
    return rows.length > 0;
  }
  if (user.rolCodigo === 'PROFESOR') {
    const rows = await query(
      `SELECT DISTINCT e.id FROM estudiantes e
       JOIN matriculas m ON m.estudiante_id = e.id AND m.estado IN ('Activa','Pendiente')
       JOIN horarios h ON h.grado_id = m.grado_id AND h.anio_lectivo_id = m.anio_lectivo_id
       WHERE e.id = ? AND h.profesor_id = ?`,
      [id, user.personId]
    );
    return rows.length > 0;
  }
  return false;
}

async function obtenerGradoDeEstudiante(estudianteId, anioLectivoId, conn) {
  const rows = await run(
    conn,
    `SELECT g.*, m.id AS matricula_id, m.estado AS matricula_estado, m.anio_lectivo_id
     FROM matriculas m
     JOIN grados g ON g.id = m.grado_id
     WHERE m.estudiante_id = ? AND m.anio_lectivo_id = ? AND m.estado IN ('Activa','Pendiente')
     ORDER BY m.fecha_matricula DESC LIMIT 1`,
    [estudianteId, anioLectivoId]
  );
  return rows[0] || null;
}

module.exports = {
  obtenerAnioActivo,
  obtenerPeriodosDeAnio,
  obtenerRolPorCodigo,
  obtenerUsuarioPorPersona,
  obtenerUsuariosPorRol,
  obtenerGradoDeEstudiante,
  puedeVerEstudiante,
};
