const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');
const { obtenerAnioActivo, puedeVerEstudiante } = require('../../utils/academico');

const ESTADOS = ['Presente', 'Tarde', 'Ausente', 'Justificado'];

async function esProfesorAsignado(profesorId, materiaId) {
  const rows = await query('SELECT id FROM materias_profesores WHERE profesor_id = ? AND materia_id = ?', [profesorId, materiaId]);
  return rows.length > 0;
}

async function verificarPermiso(user, materiaId) {
  if (user.rolCodigo === 'ADMIN') return;
  if (user.rolCodigo === 'PROFESOR') {
    if (user.personType === 'profesor' && (await esProfesorAsignado(user.personId, materiaId))) return;
    throw new ApiError(403, 'FORBIDDEN', 'Solo puedes gestionar asistencia de tus materias asignadas');
  }
  throw new ApiError(403, 'FORBIDDEN', 'No tienes permisos para gestionar asistencia');
}

async function obtenerIdsMateriasDeProfesor(profesorId) {
  const rows = await query('SELECT materia_id FROM materias_profesores WHERE profesor_id = ?', [profesorId]);
  return rows.map((r) => r.materia_id);
}

async function obtenerIdsHijosDeTutor(tutorId) {
  const rows = await query('SELECT id FROM estudiantes WHERE tutor_id = ?', [tutorId]);
  return rows.map((r) => r.id);
}

async function listar({ estudiante_id, materia_id, fecha, fecha_desde, fecha_hasta, grado_id, anio_lectivo_id, mes, anio, page = 1, limit = 200 }, user) {
  const anioId = anio_lectivo_id || (await obtenerAnioActivo())?.id;
  const condiciones = [];
  const params = [];
  if (fecha) { condiciones.push('a.fecha = ?'); params.push(fecha); }
  if (fecha_desde) { condiciones.push('a.fecha >= ?'); params.push(fecha_desde); }
  if (fecha_hasta) { condiciones.push('a.fecha <= ?'); params.push(fecha_hasta); }
  if (mes) { condiciones.push('MONTH(a.fecha) = ?'); params.push(mes); }
  if (anio) { condiciones.push('YEAR(a.fecha) = ?'); params.push(anio); }
  if (materia_id) { condiciones.push('a.materia_id = ?'); params.push(materia_id); }

  if (user.rolCodigo === 'ESTUDIANTE') {
    condiciones.push('a.estudiante_id = ?'); params.push(user.personId);
  } else if (user.rolCodigo === 'TUTOR') {
    const hijos = await obtenerIdsHijosDeTutor(user.personId);
    if (!hijos.length) return { data: [], pagination: { total: 0 } };
    condiciones.push('a.estudiante_id IN (?)'); params.push(hijos);
  } else if (user.rolCodigo === 'PROFESOR') {
    const materias = await obtenerIdsMateriasDeProfesor(user.personId);
    if (!materias.length) return { data: [], pagination: { total: 0 } };
    condiciones.push('a.materia_id IN (?)'); params.push(materias);
  }

  if (estudiante_id) { condiciones.push('a.estudiante_id = ?'); params.push(estudiante_id); }
  if (grado_id) {
    condiciones.push(`a.estudiante_id IN (
      SELECT m.estudiante_id FROM matriculas m
      WHERE m.grado_id = ? AND (? IS NULL OR m.anio_lectivo_id = ?) AND m.estado IN ('Activa','Pendiente')
    )`);
    params.push(grado_id, anioId ?? null, anioId ?? null);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const offset = (page - 1) * limit;
  const rows = await query(
    `SELECT a.*, ma.nombre AS materia_nombre, e.nombre AS estudiante_nombre, e.apellido AS estudiante_apellido
     FROM asistencias a
     JOIN materias ma ON ma.id = a.materia_id
     JOIN estudiantes e ON e.id = a.estudiante_id
     ${where} ORDER BY a.fecha DESC, e.apellido LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(*) AS n FROM asistencias a ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(
    `SELECT a.*, ma.nombre AS materia_nombre, e.nombre AS estudiante_nombre, e.apellido AS estudiante_apellido
     FROM asistencias a JOIN materias ma ON ma.id = a.materia_id JOIN estudiantes e ON e.id = a.estudiante_id
     WHERE a.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Asistencia no encontrada');
  return rows[0];
}

async function crearMasivo({ materia_id, fecha, registros }, user) {
  if (!Array.isArray(registros) || !registros.length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Debe enviar al menos un registro');
  }
  for (const r of registros) {
    if (!ESTADOS.includes(r.estado)) {
      throw new ApiError(400, 'VALIDATION_ERROR', `Estado inválido: ${r.estado}. Válidos: ${ESTADOS.join(', ')}`);
    }
  }
  await verificarPermiso(user, materia_id);
  const ids = registros.map((r) => r.estudiante_id);
  const count = await query('SELECT COUNT(*) AS n FROM estudiantes WHERE id IN (?)', [ids]);
  if (count[0].n !== new Set(ids).size) throw new ApiError(400, 'INVALID_REFERENCE', 'Uno o más estudiantes no existen');

  const guardados = [];
  for (const r of registros) {
    const existentes = await query(
      'SELECT id FROM asistencias WHERE estudiante_id = ? AND materia_id = ? AND fecha = ?',
      [r.estudiante_id, materia_id, fecha]
    );
    let id;
    if (existentes.length) {
      id = existentes[0].id;
      await query('UPDATE asistencias SET estado = ?, observaciones = ? WHERE id = ?',
        [r.estado, r.observaciones || null, id]);
    } else {
      const result = await query(
        'INSERT INTO asistencias (estudiante_id, materia_id, fecha, estado, observaciones) VALUES (?,?,?,?,?)',
        [r.estudiante_id, materia_id, fecha, r.estado, r.observaciones || null]
      );
      id = result.insertId;
    }
    guardados.push({ id, ...r });
  }
  return { materia_id, fecha, guardados };
}

async function actualizar(id, data, user) {
  const actual = await obtenerPorId(id);
  const { estado, observaciones, materia_id } = data;
  if (estado && !ESTADOS.includes(estado)) {
    throw new ApiError(400, 'VALIDATION_ERROR', `Estado inválido: ${estado}`);
  }
  await verificarPermiso(user, materia_id || actual.materia_id);
  await query('UPDATE asistencias SET estado = ?, observaciones = ? WHERE id = ?',
    [estado || actual.estado, observaciones ?? actual.observaciones, id]);
  return obtenerPorId(id);
}

async function eliminar(id, user) {
  const actual = await obtenerPorId(id);
  await verificarPermiso(user, actual.materia_id);
  await query('DELETE FROM asistencias WHERE id = ?', [id]);
  return { id };
}

async function resumenMensual({ grado_id, materia_id, anio, mes }) {
  const anioEfectivo = anio || new Date().getFullYear();
  const mesEfectivo = mes || new Date().getMonth() + 1;
  const filas = await query(
    `SELECT a.estado, COUNT(*) AS total
     FROM asistencias a
     JOIN estudiantes e ON e.id = a.estudiante_id
     JOIN matriculas m ON m.estudiante_id = e.id AND m.estado IN ('Activa','Pendiente')
     WHERE a.materia_id = ? AND m.grado_id = ? AND YEAR(a.fecha) = ? AND MONTH(a.fecha) = ?
     GROUP BY a.estado`,
    [materia_id, grado_id, anioEfectivo, mesEfectivo]
  );
  const total = filas.reduce((s, f) => s + Number(f.total), 0) || 0;
  const resultado = { anio: anioEfectivo, mes: mesEfectivo, total, estados: {} };
  for (const estado of ESTADOS) {
    const fila = filas.find((f) => f.estado === estado);
    const n = fila ? Number(fila.total) : 0;
    resultado.estados[estado] = { cantidad: n, porcentaje: total ? Math.round((n / total) * 1000) / 10 : 0 };
  }
  return resultado;
}

async function resumenEstudiante(estudianteId, anio, mes, user) {
  if (user && !(await puedeVerEstudiante(user, estudianteId))) {
    throw new ApiError(403, 'FORBIDDEN', 'No tienes acceso a la asistencia de ese estudiante');
  }
  const anioEfectivo = anio || new Date().getFullYear();
  const mesEfectivo = mes || new Date().getMonth() + 1;
  const filas = await query(
    `SELECT estado, COUNT(*) AS total FROM asistencias
     WHERE estudiante_id = ? AND YEAR(fecha) = ? AND MONTH(fecha) = ?
     GROUP BY estado`,
    [estudianteId, anioEfectivo, mesEfectivo]
  );
  const total = filas.reduce((s, f) => s + Number(f.total), 0) || 0;
  const resultado = { anio: anioEfectivo, mes: mesEfectivo, total, estados: {} };
  for (const estado of ESTADOS) {
    const fila = filas.find((f) => f.estado === estado);
    const n = fila ? Number(fila.total) : 0;
    resultado.estados[estado] = { cantidad: n, porcentaje: total ? Math.round((n / total) * 1000) / 10 : 0 };
  }
  return resultado;
}

async function contarAusenciasNoJustificadasMes(estudianteId, anio, mes) {
  const rows = await query(
    `SELECT COUNT(*) AS n FROM asistencias
     WHERE estudiante_id = ? AND estado = 'Ausente' AND YEAR(fecha) = ? AND MONTH(fecha) = ?`,
    [estudianteId, anio, mes]
  );
  return rows[0].n;
}

module.exports = {
  listar, obtenerPorId, crearMasivo, actualizar, eliminar, resumenMensual, resumenEstudiante,
  contarAusenciasNoJustificadasMes, verificarPermiso, ESTADOS,
};
