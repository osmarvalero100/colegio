const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');
const { obtenerAnioActivo, obtenerGradoDeEstudiante } = require('../../utils/academico');

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

async function listar({ grado_id, profesor_id, materia_id, anio_lectivo_id, dia, page = 1, limit = 200 }) {
  const anioId = anio_lectivo_id || (await obtenerAnioActivo())?.id;
  const condiciones = [];
  const params = [];
  if (anioId) { condiciones.push('h.anio_lectivo_id = ?'); params.push(anioId); }
  if (grado_id) { condiciones.push('h.grado_id = ?'); params.push(grado_id); }
  if (profesor_id) { condiciones.push('h.profesor_id = ?'); params.push(profesor_id); }
  if (materia_id) { condiciones.push('h.materia_id = ?'); params.push(materia_id); }
  if (dia) { condiciones.push('h.dia = ?'); params.push(dia); }
  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const offset = (page - 1) * limit;
  const rows = await query(
    `SELECT h.*, ma.nombre AS materia_nombre, ma.codigo AS materia_codigo,
            p.nombre AS profesor_nombre, p.apellido AS profesor_apellido,
            g.grado, g.seccion, g.nivel, a.anio
     FROM horarios h
     JOIN materias ma ON ma.id = h.materia_id
     JOIN profesores p ON p.id = h.profesor_id
     JOIN grados g ON g.id = h.grado_id
     JOIN anios_lectivos a ON a.id = h.anio_lectivo_id
     ${where} ORDER BY FIELD(h.dia, 'Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'), h.hora_inicio LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(*) AS n FROM horarios h ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(
    `SELECT h.*, ma.nombre AS materia_nombre, p.nombre AS profesor_nombre, p.apellido AS profesor_apellido,
            g.grado, g.seccion, a.anio
     FROM horarios h
     JOIN materias ma ON ma.id = h.materia_id
     JOIN profesores p ON p.id = h.profesor_id
     JOIN grados g ON g.id = h.grado_id
     JOIN anios_lectivos a ON a.id = h.anio_lectivo_id
     WHERE h.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Horario no encontrado');
  return rows[0];
}

async function verificarSolapamiento(data, excluirId = null) {
  const { profesor_id, grado_id, aula, dia, hora_inicio, hora_fin, anio_lectivo_id } = data;
  const params = [anio_lectivo_id, dia, hora_fin, hora_inicio];
  let extra = '';
  if (excluirId) { extra = ' AND id <> ?'; params.push(excluirId); }
  const rows = await query(
    `SELECT id, profesor_id, grado_id, aula FROM horarios
     WHERE anio_lectivo_id = ? AND dia = ? AND hora_inicio < ? AND hora_fin > ?
       AND (profesor_id = ? OR grado_id = ? OR (? IS NOT NULL AND ? <> '' AND aula = ?))
       ${extra}`,
    [...params, profesor_id, grado_id, aula, aula, aula]
  );
  if (!rows.length) return;
  const conflictos = [];
  if (rows.some((r) => r.profesor_id === Number(profesor_id))) conflictos.push('El profesor ya tiene una clase en ese horario');
  if (rows.some((r) => r.grado_id === Number(grado_id))) conflictos.push('El grado ya tiene una clase en ese horario');
  if (aula && rows.some((r) => r.aula && String(r.aula).toLowerCase() === String(aula).toLowerCase())) conflictos.push('El aula ya está ocupada en ese horario');
  throw new ApiError(409, 'HORARIO_CONFLICTO', conflictos.join('. ') || 'Ya existe un horario que se solapa', conflictos);
}

async function crear(data) {
  const { materia_id, profesor_id, grado_id, anio_lectivo_id, dia, hora_inicio, hora_fin, aula } = data;
  const anioId = anio_lectivo_id || (await obtenerAnioActivo())?.id;
  if (!anioId) throw new ApiError(400, 'VALIDATION_ERROR', 'No hay un año lectivo activo');
  if (!DIAS.includes(dia)) throw new ApiError(400, 'VALIDATION_ERROR', 'Día inválido');
  if (hora_fin <= hora_inicio) throw new ApiError(400, 'VALIDATION_ERROR', 'hora_fin debe ser mayor que hora_inicio');

  await verificarSolapamiento({ ...data, anio_lectivo_id: anioId });

  const result = await query(
    'INSERT INTO horarios (materia_id, profesor_id, grado_id, anio_lectivo_id, dia, hora_inicio, hora_fin, aula) VALUES (?,?,?,?,?,?,?,?)',
    [materia_id, profesor_id, grado_id, anioId, dia, hora_inicio, hora_fin, aula || null]
  );
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { materia_id, profesor_id, grado_id, anio_lectivo_id, dia, hora_inicio, hora_fin, aula } = data;
  if (hora_fin <= hora_inicio) throw new ApiError(400, 'VALIDATION_ERROR', 'hora_fin debe ser mayor que hora_inicio');
  await verificarSolapamiento({ ...data, anio_lectivo_id }, id);
  await query(
    'UPDATE horarios SET materia_id = ?, profesor_id = ?, grado_id = ?, anio_lectivo_id = ?, dia = ?, hora_inicio = ?, hora_fin = ?, aula = ? WHERE id = ?',
    [materia_id, profesor_id, grado_id, anio_lectivo_id, dia, hora_inicio, hora_fin, aula || null, id]
  );
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM horarios WHERE id = ?', [id]);
  return { id };
}

async function horarioDeEstudiante(estudianteId) {
  const anio = await obtenerAnioActivo();
  if (!anio) return [];
  const grado = await obtenerGradoDeEstudiante(estudianteId, anio.id);
  if (!grado) return [];
  return query(
    `SELECT h.*, ma.nombre AS materia_nombre, ma.codigo AS materia_codigo,
            p.nombre AS profesor_nombre, p.apellido AS profesor_apellido, g.grado, g.seccion
     FROM horarios h
     JOIN materias ma ON ma.id = h.materia_id
     JOIN profesores p ON p.id = h.profesor_id
     JOIN grados g ON g.id = h.grado_id
     WHERE h.grado_id = ? AND h.anio_lectivo_id = ?
     ORDER BY FIELD(h.dia,'Lunes','Martes','Miércoles','Jueves','Viernes'), h.hora_inicio`,
    [grado.id, anio.id]
  );
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar, horarioDeEstudiante };
