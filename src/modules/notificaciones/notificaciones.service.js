const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

async function listar(usuarioId, { leida, page = 1, limit = 50 }) {
  const condiciones = ['n.usuario_id = ?'];
  const params = [usuarioId];
  if (leida === 'true' || leida === true) { condiciones.push('n.leida = TRUE'); }
  if (leida === 'false' || leida === false) { condiciones.push('n.leida = FALSE'); }
  const where = `WHERE ${condiciones.join(' AND ')}`;
  const offset = (page - 1) * limit;
  const rows = await query(
    `SELECT n.*, t.codigo AS tipo_codigo, t.descripcion AS tipo_descripcion
     FROM notificaciones n JOIN tipos_notificacion t ON t.id = n.tipo_id
     ${where} ORDER BY n.fecha_creacion DESC LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(*) AS n FROM notificaciones n ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function contarNoLeidas(usuarioId) {
  const rows = await query('SELECT COUNT(*) AS n FROM notificaciones WHERE usuario_id = ? AND leida = FALSE', [usuarioId]);
  return { no_leidas: rows[0].n };
}

async function marcarLeida(id, usuarioId) {
  const rows = await query('SELECT id, usuario_id FROM notificaciones WHERE id = ?', [id]);
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Notificación no encontrada');
  if (rows[0].usuario_id !== usuarioId) {
    throw new ApiError(403, 'FORBIDDEN', 'No puedes marcar como leída una notificación de otro usuario');
  }
  await query("UPDATE notificaciones SET leida = TRUE, fecha_lectura = NOW() WHERE id = ?", [id]);
  return { id };
}

async function marcarTodasLeidas(usuarioId) {
  const result = await query("UPDATE notificaciones SET leida = TRUE, fecha_lectura = NOW() WHERE usuario_id = ? AND leida = FALSE", [usuarioId]);
  return { actualizadas: result.affectedRows };
}

module.exports = { listar, contarNoLeidas, marcarLeida, marcarTodasLeidas };
