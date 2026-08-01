const { query, run } = require('../config/db');
const { ApiError } = require('../utils/ApiError');

async function obtenerTipoId(codigo, conn) {
  const rows = await run(conn, 'SELECT id FROM tipos_notificacion WHERE codigo = ?', [codigo]);
  if (!rows.length) {
    throw new ApiError(500, 'TIPO_NOTIFICACION_INVALIDO', `Tipo de notificación no existe: ${codigo}`);
  }
  return rows[0].id;
}

async function crearNotificacion({
  tipoCodigo,
  usuarioId,
  titulo,
  mensaje,
  referenciaTabla = null,
  referenciaId = null,
  conn = null,
}) {
  const tipoId = await obtenerTipoId(tipoCodigo, conn);
  const result = await run(
    conn,
    `INSERT INTO notificaciones (tipo_id, usuario_id, titulo, mensaje, referencia_tabla, referencia_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [tipoId, usuarioId, titulo, mensaje, referenciaTabla, referenciaId]
  );
  return result.insertId;
}

async function notificarUsuariosPorRol({ rolCodigo, ...datos }) {
  const usuarios = await query(
    `SELECT u.id FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE r.codigo = ?`,
    [rolCodigo]
  );
  for (const u of usuarios) {
    await crearNotificacion({ ...datos, usuarioId: u.id });
  }
  return usuarios.length;
}

async function notificarATutor({ tipoCodigo, estudianteId, titulo, mensaje, referenciaTabla, referenciaId, conn }) {
  const rows = await run(
    conn,
    `SELECT u.id FROM usuarios u
     JOIN estudiantes e ON e.tutor_id = u.tutor_id
     WHERE e.id = ? AND u.tutor_id IS NOT NULL`,
    [estudianteId]
  );
  for (const r of rows) {
    await crearNotificacion({
      tipoCodigo, usuarioId: r.id, titulo, mensaje, referenciaTabla, referenciaId, conn,
    });
  }
  return rows.length;
}

async function notificacionExisteHoy({ tipoCodigo, usuarioId, referenciaId, conn }) {
  const rows = await run(
    conn,
    `SELECT n.id FROM notificaciones n
     JOIN tipos_notificacion t ON t.id = n.tipo_id
     WHERE t.codigo = ? AND n.usuario_id = ? AND n.referencia_id = ?
       AND DATE(n.fecha_creacion) = CURDATE()
     LIMIT 1`,
    [tipoCodigo, usuarioId, referenciaId]
  );
  return rows.length > 0;
}

module.exports = {
  crearNotificacion,
  notificarUsuariosPorRol,
  notificarATutor,
  notificacionExisteHoy,
};
