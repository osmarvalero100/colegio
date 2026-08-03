const { query, getConnection, run } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');
const { obtenerAnioActivo } = require('../../utils/academico');
const { notificarATutor } = require('../../services/notificaciones.service');

async function listar({ anio_lectivo_id, grado_id, estado, estudiante_id, search, page = 1, limit = 100 }) {
  const anioId = anio_lectivo_id || (await obtenerAnioActivo())?.id;
  const condiciones = [];
  const params = [];
  if (anioId) { condiciones.push('m.anio_lectivo_id = ?'); params.push(anioId); }
  if (grado_id) { condiciones.push('m.grado_id = ?'); params.push(grado_id); }
  if (estado) { condiciones.push('m.estado = ?'); params.push(estado); }
  if (search) {
    condiciones.push('(e.nombre LIKE ? OR e.apellido LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (estudiante_id) {
    const ids = String(estudiante_id).split(',').filter(Boolean).map(Number);
    if (ids.length === 1) { condiciones.push('m.estudiante_id = ?'); params.push(ids[0]); }
    else if (ids.length > 1) { condiciones.push('m.estudiante_id IN (?)'); params.push(ids); }
  }
  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const offset = (page - 1) * limit;
  const rows = await query(
    `SELECT m.*, e.nombre AS estudiante_nombre, e.apellido AS estudiante_apellido,
            g.grado, g.seccion, g.nivel, a.anio, t.nombre AS tutor_nombre
     FROM matriculas m
     JOIN estudiantes e ON e.id = m.estudiante_id
     JOIN grados g ON g.id = m.grado_id
     JOIN anios_lectivos a ON a.id = m.anio_lectivo_id
     LEFT JOIN tutores t ON t.id = e.tutor_id
     ${where} ORDER BY m.estado, e.apellido, e.nombre LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(*) AS n FROM matriculas m JOIN estudiantes e ON e.id = m.estudiante_id ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(
    `SELECT m.*, e.nombre AS estudiante_nombre, e.apellido AS estudiante_apellido, e.tutor_id,
            g.grado, g.seccion, g.nivel, a.anio, t.nombre AS tutor_nombre
     FROM matriculas m
     JOIN estudiantes e ON e.id = m.estudiante_id
     JOIN grados g ON g.id = m.grado_id
     JOIN anios_lectivos a ON a.id = m.anio_lectivo_id
     LEFT JOIN tutores t ON t.id = e.tutor_id
     WHERE m.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Matrícula no encontrada');
  return rows[0];
}

async function verificarCapacidad(gradoId, anioId, conn) {
  const [grado] = await run(conn,
    'SELECT capacidad FROM grados WHERE id = ?', [gradoId]);
  if (!grado) throw new ApiError(400, 'INVALID_REFERENCE', 'El grado no existe');
  if (!grado.capacidad) return;
  const [count] = await run(conn,
    `SELECT COUNT(*) AS n FROM matriculas
     WHERE grado_id = ? AND anio_lectivo_id = ? AND estado IN ('Activa','Pendiente')`,
    [gradoId, anioId]);
  if (count.n >= grado.capacidad) {
    throw new ApiError(409, 'CAPACIDAD_COMPLETA', `El grado ya alcanzó su capacidad de ${grado.capacidad} estudiantes`);
  }
}

async function crear(data, user) {
  const { estudiante_id, grado_id, anio_lectivo_id, fecha_matricula, estado } = data;
  const estadoInicial = estado || 'Pendiente';
  if (!['Pendiente', 'Activa'].includes(estadoInicial)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'El estado inicial de una matrícula debe ser Pendiente o Activa');
  }
  const anioId = anio_lectivo_id || (await obtenerAnioActivo())?.id;
  if (!anioId) throw new ApiError(400, 'VALIDATION_ERROR', 'No hay un año lectivo activo');

  const conn = await getConnection();
  try {
    await conn.beginTransaction();

    const [estudianteRows] = await conn.query('SELECT id, tutor_id FROM estudiantes WHERE id = ?', [estudiante_id]);
    const estudiante = estudianteRows[0];
    if (!estudiante) throw new ApiError(400, 'INVALID_REFERENCE', 'El estudiante no existe');

    const [duplicadaRows] = await conn.query(
      'SELECT id FROM matriculas WHERE estudiante_id = ? AND anio_lectivo_id = ?',
      [estudiante_id, anioId]
    );
    const duplicada = duplicadaRows[0];
    if (duplicada) {
      throw new ApiError(409, 'MATRICULA_DUPLICADA', 'El estudiante ya tiene una matrícula en este año lectivo');
    }

    await verificarCapacidad(grado_id, anioId, conn);

    const [result] = await conn.query(
      'INSERT INTO matriculas (estudiante_id, grado_id, anio_lectivo_id, fecha_matricula, estado) VALUES (?,?,?,?,?)',
      [estudiante_id, grado_id, anioId, fecha_matricula || new Date().toISOString().slice(0, 10), estadoInicial]
    );

    await notificarATutor({
      tipoCodigo: 'MATRICULA',
      estudianteId: estudiante_id,
      titulo: 'Matrícula registrada',
      mensaje: `Se registró la matrícula del estudiante en el año lectivo. Estado: ${estadoInicial}`,
      referenciaTabla: 'matriculas',
      referenciaId: result.insertId,
      conn,
    });

    await conn.commit();
    return obtenerPorId(result.insertId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

const ORDEN = { Pendiente: 0, Activa: 1, Retirada: 2 };

async function cambiarEstado(id, nuevoEstado, user) {
  const matricula = await obtenerPorId(id);
  const actual = matricula.estado;

  if (!['Pendiente', 'Activa', 'Retirada'].includes(nuevoEstado)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Estado inválido. Estados válidos: Pendiente, Activa, Retirada');
  }
  if (actual === nuevoEstado) return matricula;

  const esAdmin = user.rolCodigo === 'ADMIN';
  if (!esAdmin) {
    const saltoValido = (actual === 'Pendiente' && nuevoEstado === 'Activa') || (actual === 'Activa' && nuevoEstado === 'Retirada');
    if (!saltoValido) {
      throw new ApiError(400, 'TRANSICION_INVALIDA', 'Transición no permitida. La secuencia válida es Pendiente → Activa → Retirada');
    }
  }

  await query('UPDATE matriculas SET estado = ? WHERE id = ?', [nuevoEstado, id]);

  await notificarATutor({
    tipoCodigo: 'MATRICULA',
    estudianteId: matricula.estudiante_id,
    titulo: 'Estado de matrícula actualizado',
    mensaje: `La matrícula del estudiante cambió de ${actual} a ${nuevoEstado}`,
    referenciaTabla: 'matriculas',
    referenciaId: id,
  });

  return obtenerPorId(id);
}

async function actualizar(id, data) {
  await obtenerPorId(id);
  const { grado_id, anio_lectivo_id, fecha_matricula } = data;
  if (grado_id) {
    const [g] = await query('SELECT id FROM grados WHERE id = ?', [grado_id]);
    if (!g) throw new ApiError(400, 'INVALID_REFERENCE', 'El grado no existe');
  }
  const campos = [];
  const params = [];
  if (grado_id) { campos.push('grado_id = ?'); params.push(grado_id); }
  if (anio_lectivo_id) { campos.push('anio_lectivo_id = ?'); params.push(anio_lectivo_id); }
  if (fecha_matricula !== undefined) { campos.push('fecha_matricula = ?'); params.push(fecha_matricula || null); }
  if (!campos.length) return obtenerPorId(id);
  params.push(id);
  await query(`UPDATE matriculas SET ${campos.join(', ')} WHERE id = ?`, params);
  return obtenerPorId(id);
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM matriculas WHERE id = ?', [id]);
  return { id };
}

module.exports = { listar, obtenerPorId, crear, cambiarEstado, actualizar, eliminar };
