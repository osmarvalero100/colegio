const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

const TABLA = 'especialidades';

async function listar({ search = '', page = 1, limit = 100 }) {
  const offset = (page - 1) * limit;
  const where = search ? 'WHERE nombre LIKE ?' : '';
  const params = search ? [`%${search}%`] : [];
  const rows = await query(`SELECT * FROM ${TABLA} ${where} ORDER BY nombre LIMIT ? OFFSET ?`, [...params, Number(limit), Number(offset)]);
  const total = await query(`SELECT COUNT(*) AS n FROM ${TABLA} ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(`SELECT * FROM ${TABLA} WHERE id = ?`, [id]);
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Especialidad no encontrada');
  return rows[0];
}

async function crear(data) {
  const [existing] = await query('SELECT id FROM especialidades WHERE LOWER(nombre) = LOWER(?)', [data.nombre]);
  if (existing) throw new ApiError(409, 'DUPLICADO', 'Ya existe una especialidad con ese nombre');
  const result = await query('INSERT INTO especialidades (nombre) VALUES (?)', [data.nombre]);
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const [existing] = await query('SELECT id FROM especialidades WHERE LOWER(nombre) = LOWER(?) AND id <> ?', [data.nombre, id]);
  if (existing) throw new ApiError(409, 'DUPLICADO', 'Ya existe una especialidad con ese nombre');
  await query('UPDATE especialidades SET nombre = ? WHERE id = ?', [data.nombre, id]);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM especialidades WHERE id = ?', [id]);
  return { id };
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar };
