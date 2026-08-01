const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

async function listar({ search = '', page = 1, limit = 100 }) {
  const offset = (page - 1) * limit;
  const where = search ? 'WHERE nombre LIKE ?' : '';
  const params = search ? [`%${search}%`] : [];
  const rows = await query(`SELECT * FROM conceptos_pago ${where} ORDER BY nombre LIMIT ? OFFSET ?`, [...params, Number(limit), Number(offset)]);
  const total = await query(`SELECT COUNT(*) AS n FROM conceptos_pago ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query('SELECT * FROM conceptos_pago WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Concepto de pago no encontrado');
  return rows[0];
}

async function crear(data) {
  const { nombre, monto_sugerido } = data;
  const [existing] = await query('SELECT id FROM conceptos_pago WHERE LOWER(nombre) = LOWER(?)', [nombre]);
  if (existing) throw new ApiError(409, 'DUPLICADO', 'Ya existe un concepto con ese nombre');
  const result = await query('INSERT INTO conceptos_pago (nombre, monto_sugerido) VALUES (?,?)', [nombre, monto_sugerido ?? null]);
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { nombre, monto_sugerido } = data;
  const [existing] = await query('SELECT id FROM conceptos_pago WHERE LOWER(nombre) = LOWER(?) AND id <> ?', [nombre, id]);
  if (existing) throw new ApiError(409, 'DUPLICADO', 'Ya existe un concepto con ese nombre');
  await query('UPDATE conceptos_pago SET nombre = ?, monto_sugerido = ? WHERE id = ?', [nombre, monto_sugerido ?? null, id]);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM conceptos_pago WHERE id = ?', [id]);
  return { id };
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar };
