const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

async function listar({ page = 1, limit = 100 }) {
  const offset = (page - 1) * limit;
  const rows = await query('SELECT * FROM anios_lectivos ORDER BY anio DESC LIMIT ? OFFSET ?', [Number(limit), Number(offset)]);
  const total = await query('SELECT COUNT(*) AS n FROM anios_lectivos');
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query('SELECT * FROM anios_lectivos WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Año lectivo no encontrado');
  return rows[0];
}

async function crear(data) {
  const { anio, fecha_inicio, fecha_fin, estado } = data;
  if (!anio) throw new ApiError(400, 'VALIDATION_ERROR', 'anio es requerido');
  const [existing] = await query('SELECT id FROM anios_lectivos WHERE anio = ?', [anio]);
  if (existing) throw new ApiError(409, 'DUPLICADO', `El año ${anio} ya existe`);
  const result = await query('INSERT INTO anios_lectivos (anio, fecha_inicio, fecha_fin, estado) VALUES (?,?,?,?)',
    [anio, fecha_inicio || null, fecha_fin || null, estado || 'Activo']);
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { anio, fecha_inicio, fecha_fin, estado } = data;
  const [existing] = await query('SELECT id FROM anios_lectivos WHERE anio = ? AND id <> ?', [anio, id]);
  if (existing) throw new ApiError(409, 'DUPLICADO', `El año ${anio} ya existe`);
  await query('UPDATE anios_lectivos SET anio = ?, fecha_inicio = ?, fecha_fin = ?, estado = ? WHERE id = ?',
    [anio, fecha_inicio ?? null, fecha_fin ?? null, estado || 'Activo', id]);
  return obtenerPorId(id);
}

async function cambiarEstado(id, estado) {
  await obtenerPorId(id);
  if (!['Activo', 'Cerrado'].includes(estado)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Estado debe ser Activo o Cerrado');
  }
  if (estado === 'Activo') {
    await query("UPDATE anios_lectivos SET estado = 'Cerrado' WHERE estado = 'Activo' AND id <> ?", [id]);
  }
  await query('UPDATE anios_lectivos SET estado = ? WHERE id = ?', [estado, id]);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM anios_lectivos WHERE id = ?', [id]);
  return { id };
}

module.exports = { listar, obtenerPorId, crear, actualizar, cambiarEstado, eliminar };
