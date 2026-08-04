const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');
const { obtenerAnioActivo, puedeVerEstudiante } = require('../../utils/academico');
const { notificarUsuariosPorRol, crearNotificacion } = require('../../services/notificaciones.service');

const NOTA_MIN = 1.0;
const NOTA_MAX = 5.0;
const NOTA_APROBACION = 3.0;

async function esProfesorAsignado(profesorId, materiaId) {
  const rows = await query('SELECT id FROM materias_profesores WHERE profesor_id = ? AND materia_id = ?', [profesorId, materiaId]);
  return rows.length > 0;
}

async function verificarPermiso(user, materiaId) {
  if (user.rolCodigo === 'ADMIN') return;
  if (user.rolCodigo === 'PROFESOR') {
    if (user.personType === 'profesor' && (await esProfesorAsignado(user.personId, materiaId))) return;
    throw new ApiError(403, 'FORBIDDEN', 'Solo puedes registrar notas de tus materias asignadas');
  }
  throw new ApiError(403, 'FORBIDDEN', 'No tienes permisos para gestionar notas');
}

async function obtenerIdsMateriasDeProfesor(profesorId) {
  const rows = await query('SELECT materia_id FROM materias_profesores WHERE profesor_id = ?', [profesorId]);
  return rows.map((r) => r.materia_id);
}

async function obtenerIdsHijosDeTutor(tutorId) {
  const rows = await query('SELECT id FROM estudiantes WHERE tutor_id = ?', [tutorId]);
  return rows.map((r) => r.id);
}

async function listar({ estudiante_id, materia_id, periodo_id, grado_id, anio_lectivo_id, page = 1, limit = 200 }, user) {
  const anioId = anio_lectivo_id || (await obtenerAnioActivo())?.id;
  const condiciones = [];
  const params = [];
  if (anioId) { condiciones.push('p.anio_lectivo_id = ?'); params.push(anioId); }
  if (periodo_id) { condiciones.push('n.periodo_id = ?'); params.push(periodo_id); }
  if (materia_id) { condiciones.push('n.materia_id = ?'); params.push(materia_id); }

  if (user.rolCodigo === 'ESTUDIANTE') {
    condiciones.push('n.estudiante_id = ?'); params.push(user.personId);
  } else if (user.rolCodigo === 'TUTOR') {
    const hijos = await obtenerIdsHijosDeTutor(user.personId);
    if (!hijos.length) return { data: [], pagination: { total: 0 } };
    condiciones.push('n.estudiante_id IN (?)'); params.push(hijos);
  } else if (user.rolCodigo === 'PROFESOR') {
    const materias = await obtenerIdsMateriasDeProfesor(user.personId);
    if (!materias.length) return { data: [], pagination: { total: 0 } };
    condiciones.push('n.materia_id IN (?)'); params.push(materias);
  }

  if (estudiante_id) { condiciones.push('n.estudiante_id = ?'); params.push(estudiante_id); }
  if (grado_id) {
    condiciones.push(`n.estudiante_id IN (
      SELECT m.estudiante_id FROM matriculas m WHERE m.grado_id = ? AND m.estado IN ('Activa','Pendiente')
    )`);
    params.push(grado_id);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const offset = (page - 1) * limit;
  const rows = await query(
    `SELECT n.*, ma.nombre AS materia_nombre, p.nombre AS periodo_nombre,
            e.nombre AS estudiante_nombre, e.apellido AS estudiante_apellido
     FROM notas n
     JOIN materias ma ON ma.id = n.materia_id
     JOIN periodos_academicos p ON p.id = n.periodo_id
     JOIN estudiantes e ON e.id = n.estudiante_id
     ${where} ORDER BY e.apellido, e.nombre, n.periodo_id, n.id DESC LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(*) AS n FROM notas n JOIN periodos_academicos p ON p.id = n.periodo_id ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(
    `SELECT n.*, ma.nombre AS materia_nombre, p.nombre AS periodo_nombre,
            e.nombre AS estudiante_nombre, e.apellido AS estudiante_apellido
     FROM notas n
     JOIN materias ma ON ma.id = n.materia_id
     JOIN periodos_academicos p ON p.id = n.periodo_id
     JOIN estudiantes e ON e.id = n.estudiante_id
     WHERE n.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Nota no encontrada');
  return rows[0];
}

async function planilla({ grado_id, materia_id, periodo_id, search }) {
  const [periodo] = await query('SELECT id, anio_lectivo_id, nombre FROM periodos_academicos WHERE id = ?', [periodo_id]);
  if (!periodo) throw new ApiError(400, 'INVALID_REFERENCE', 'El periodo no existe');
  const condiciones = ['m.grado_id = ?', 'm.anio_lectivo_id = ?', "m.estado IN ('Activa','Pendiente')"];
  const params = [grado_id, periodo.anio_lectivo_id];
  if (search) {
    condiciones.push('(e.nombre LIKE ? OR e.apellido LIKE ? OR CONCAT(e.nombre, " ", e.apellido) LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  const estudiantes = await query(
    `SELECT e.id, e.nombre, e.apellido FROM estudiantes e
     JOIN matriculas m ON m.estudiante_id = e.id
     WHERE ${condiciones.join(' AND ')}
     ORDER BY e.apellido, e.nombre`,
    params
  );
  const notas = await query(
    `SELECT * FROM notas WHERE materia_id = ? AND periodo_id = ?
     ORDER BY estudiante_id, id DESC`,
    [materia_id, periodo_id]
  );
  const resultado = estudiantes.map((e) => {
    const delEstudiante = notas.filter((n) => n.estudiante_id === e.id);
    const promedio = delEstudiante.length
      ? delEstudiante.reduce((s, n) => s + n.nota * (n.porcentaje || 0), 0) / delEstudiante.reduce((s, n) => s + (n.porcentaje || 0), 0)
      : null;
    return {
      estudiante: e,
      notas: delEstudiante,
      promedio: promedio != null ? Math.round(promedio * 100) / 100 : null,
    };
  });
  return { periodo, data: resultado };
}

async function promedioEstudiante(estudianteId, anioLectivoId, user) {
  if (user && !(await puedeVerEstudiante(user, estudianteId))) {
    throw new ApiError(403, 'FORBIDDEN', 'No tienes acceso a las notas de ese estudiante');
  }
  const anioId = anioLectivoId || (await obtenerAnioActivo())?.id;
  const filas = await query(
    `SELECT n.materia_id, ma.nombre AS materia_nombre, ma.codigo AS materia_codigo,
            ROUND(SUM(n.nota * n.porcentaje) / NULLIF(SUM(n.porcentaje), 0), 2) AS promedio
     FROM notas n
     JOIN materias ma ON ma.id = n.materia_id
     JOIN periodos_academicos p ON p.id = n.periodo_id
     WHERE n.estudiante_id = ? AND (? IS NULL OR p.anio_lectivo_id = ?)
     GROUP BY n.materia_id, ma.nombre, ma.codigo
     ORDER BY ma.nombre`,
    [estudianteId, anioId ?? null, anioId ?? null]
  );
  const general = filas.length
    ? filas.reduce((s, f) => s + f.promedio, 0) / filas.length
    : null;
  return { materias: filas, promedio_general: general != null ? Math.round(general * 100) / 100 : null };
}

async function crear(data, user) {
  const { estudiante_id, materia_id, periodo_id, nota, porcentaje, observaciones } = data;
  if (nota < NOTA_MIN || nota > NOTA_MAX) {
    throw new ApiError(400, 'NOTA_FUERA_RANGO', `La nota debe estar entre ${NOTA_MIN} y ${NOTA_MAX}`);
  }
  await verificarPermiso(user, materia_id);
  const [estudiante] = await query('SELECT id FROM estudiantes WHERE id = ?', [estudiante_id]);
  if (!estudiante) throw new ApiError(400, 'INVALID_REFERENCE', 'El estudiante no existe');
  const [periodo] = await query('SELECT id FROM periodos_academicos WHERE id = ?', [periodo_id]);
  if (!periodo) throw new ApiError(400, 'INVALID_REFERENCE', 'El periodo no existe');

  const result = await query(
    'INSERT INTO notas (estudiante_id, materia_id, periodo_id, nota, porcentaje, observaciones) VALUES (?,?,?,?,?,?)',
    [estudiante_id, materia_id, periodo_id, nota, porcentaje ?? 100, observaciones || null]
  );
  await notificarNotaBaja({ estudiante_id, materia_id, nota });
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data, user) {
  const notaActual = await obtenerPorId(id);
  const { nota, porcentaje, observaciones, estudiante_id, materia_id, periodo_id } = data;
  if (nota != null && (nota < NOTA_MIN || nota > NOTA_MAX)) {
    throw new ApiError(400, 'NOTA_FUERA_RANGO', `La nota debe estar entre ${NOTA_MIN} y ${NOTA_MAX}`);
  }
  const materiaFinal = materia_id || notaActual.materia_id;
  await verificarPermiso(user, materiaFinal);
  await query(
    'UPDATE notas SET estudiante_id = ?, materia_id = ?, periodo_id = ?, nota = ?, porcentaje = ?, observaciones = ? WHERE id = ?',
    [estudiante_id || notaActual.estudiante_id, materiaFinal, periodo_id || notaActual.periodo_id,
     nota != null ? nota : notaActual.nota, porcentaje ?? notaActual.porcentaje ?? 100, observaciones ?? notaActual.observaciones, id]
  );
  const actualizada = await obtenerPorId(id);
  if (actualizada.nota < NOTA_APROBACION) {
    await notificarNotaBaja({ estudiante_id: actualizada.estudiante_id, materia_id: actualizada.materia_id, nota: actualizada.nota });
  }
  return actualizada;
}

async function eliminar(id, user) {
  const nota = await obtenerPorId(id);
  await verificarPermiso(user, nota.materia_id);
  await query('DELETE FROM notas WHERE id = ?', [id]);
  return { id };
}

async function notificarNotaBaja({ estudiante_id, materia_id, nota }) {
  if (nota >= NOTA_APROBACION) return;
  const [estudiante] = await query('SELECT nombre, apellido FROM estudiantes WHERE id = ?', [estudiante_id]);
  const [materia] = await query('SELECT nombre FROM materias WHERE id = ?', [materia_id]);
  const nombre = estudiante ? `${estudiante.nombre} ${estudiante.apellido}` : `#${estudiante_id}`;
  const titulo = 'Nota baja registrada';
  const mensaje = `${nombre} obtuvo ${nota.toFixed(1)} en ${materia ? materia.nombre : 'la materia'} (mínimo aprobatorio ${NOTA_APROBACION.toFixed(1)})`;
  const base = { titulo, mensaje, referenciaTabla: 'notas', referenciaId: null };
  const profesores = await query(
    `SELECT u.id FROM usuarios u JOIN materias_profesores mp ON mp.profesor_id = u.profesor_id WHERE mp.materia_id = ?`,
    [materia_id]
  );
  for (const p of profesores) {
    await crearNotificacion({ tipoCodigo: 'NOTA_BAJA', usuarioId: p.id, ...base });
  }
  await notificarUsuariosPorRol({ rolCodigo: 'SECRETARIA', tipoCodigo: 'NOTA_BAJA', ...base });
}

module.exports = {
  listar, obtenerPorId, planilla, promedioEstudiante, crear, actualizar, eliminar, verificarPermiso, esProfesorAsignado,
};
