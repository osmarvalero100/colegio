const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

async function listar({ anio_lectivo_id, page = 1, limit = 100 }) {
  const offset = (page - 1) * limit;
  const where = anio_lectivo_id ? 'WHERE anio_lectivo_id = ?' : '';
  const params = anio_lectivo_id ? [anio_lectivo_id] : [];
  const rows = await query(`SELECT p.*, a.anio FROM periodos_academicos p JOIN anios_lectivos a ON a.id = p.anio_lectivo_id ${where} ORDER BY p.anio_lectivo_id, p.numero LIMIT ? OFFSET ?`, [...params, Number(limit), Number(offset)]);
  const total = await query(`SELECT COUNT(*) AS n FROM periodos_academicos ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query('SELECT * FROM periodos_academicos WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Periodo académico no encontrado');
  return rows[0];
}

async function crear(data) {
  const { anio_lectivo_id, numero, nombre, fecha_inicio, fecha_fin, ponderacion } = data;
  const [anio] = await query('SELECT id FROM anios_lectivos WHERE id = ?', [anio_lectivo_id]);
  if (!anio) throw new ApiError(400, 'INVALID_REFERENCE', 'El año lectivo no existe');
  const [existing] = await query('SELECT id FROM periodos_academicos WHERE anio_lectivo_id = ? AND numero = ?', [anio_lectivo_id, numero]);
  if (existing) throw new ApiError(409, 'DUPLICADO', `El periodo ${numero} ya existe para ese año lectivo`);
  const result = await query('INSERT INTO periodos_academicos (anio_lectivo_id, numero, nombre, fecha_inicio, fecha_fin, ponderacion) VALUES (?,?,?,?,?,?)',
    [anio_lectivo_id, numero, nombre, fecha_inicio || null, fecha_fin || null, ponderacion ?? null]);
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { numero, nombre, fecha_inicio, fecha_fin, ponderacion, anio_lectivo_id } = data;
  const [existing] = await query('SELECT id FROM periodos_academicos WHERE anio_lectivo_id = ? AND numero = ? AND id <> ?', [anio_lectivo_id, numero, id]);
  if (existing) throw new ApiError(409, 'DUPLICADO', `El periodo ${numero} ya existe para ese año lectivo`);
  await query('UPDATE periodos_academicos SET anio_lectivo_id = ?, numero = ?, nombre = ?, fecha_inicio = ?, fecha_fin = ?, ponderacion = ? WHERE id = ?',
    [anio_lectivo_id, numero, nombre, fecha_inicio ?? null, fecha_fin ?? null, ponderacion ?? null, id]);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM periodos_academicos WHERE id = ?', [id]);
  return { id };
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar };
