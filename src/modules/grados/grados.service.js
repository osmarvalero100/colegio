const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

const TABLA = 'grados';

async function listar({ search = '', page = 1, limit = 100 }) {
  const offset = (page - 1) * limit;
  const where = search ? "WHERE CONCAT(IFNULL(grado,''),IFNULL(seccion,''),IFNULL(nivel,'')) LIKE ?" : '';
  const params = search ? [`%${search}%`] : [];
  const rows = await query(
    `SELECT g.*,
       (SELECT COUNT(*) FROM matriculas m
         JOIN anios_lectivos a ON a.id = m.anio_lectivo_id AND a.estado='Activo'
         WHERE m.grado_id = g.id AND m.estado IN ('Activa','Pendiente')) AS matriculados_activos
     FROM ${TABLA} g ${where} ORDER BY g.grado, g.seccion LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(*) AS n FROM ${TABLA} ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(`SELECT * FROM ${TABLA} WHERE id = ?`, [id]);
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Grado no encontrado');
  return rows[0];
}

async function crear(data) {
  const { grado, nivel, seccion, capacidad } = data;
  if (!grado || !seccion) throw new ApiError(400, 'VALIDATION_ERROR', 'grado y seccion son requeridos');
  const [existing] = await query('SELECT id FROM grados WHERE grado = ? AND seccion = ?', [grado, seccion]);
  if (existing) throw new ApiError(409, 'DUPLICADO', `El grado ${grado}${seccion} ya existe`);
  const result = await query('INSERT INTO grados (grado, nivel, seccion, capacidad) VALUES (?,?,?,?)',
    [grado, nivel || null, seccion, capacidad ?? null]);
  return obtenerPorId(result.insertId);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { grado, nivel, seccion, capacidad } = data;
  const [existing] = await query('SELECT id FROM grados WHERE grado = ? AND seccion = ? AND id <> ?', [grado, seccion, id]);
  if (existing) throw new ApiError(409, 'DUPLICADO', `El grado ${grado}${seccion} ya existe`);
  await query('UPDATE grados SET grado = ?, nivel = ?, seccion = ?, capacidad = ? WHERE id = ?',
    [grado, nivel || null, seccion, capacidad ?? null, id]);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM grados WHERE id = ?', [id]);
  return { id };
}

module.exports = { listar, obtenerPorId, crear, actualizar, eliminar };
