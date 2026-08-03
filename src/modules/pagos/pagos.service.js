const { query } = require('../../config/db');
const { ApiError } = require('../../utils/ApiError');

function calcularEstado({ fecha_pago, fecha_vencimiento }) {
  if (fecha_pago) return 'Pagado';
  if (fecha_vencimiento && fecha_vencimiento < new Date().toISOString().slice(0, 10)) return 'Vencido';
  return 'Pendiente';
}

async function obtenerIdsHijosDeTutor(tutorId) {
  const rows = await query('SELECT id FROM estudiantes WHERE tutor_id = ?', [tutorId]);
  return rows.map((r) => r.id);
}

async function listar({ estudiante_id, estado, concepto_id, periodo_referencia, anio, mes, search, page = 1, limit = 100 }, user) {
  const condiciones = [];
  const params = [];

  if (user.rolCodigo === 'TUTOR') {
    const hijos = await obtenerIdsHijosDeTutor(user.personId);
    if (!hijos.length) return { data: [], pagination: { total: 0 } };
    if (estudiante_id) {
      if (!hijos.includes(Number(estudiante_id))) {
        throw new ApiError(403, 'FORBIDDEN', 'No tienes acceso a los pagos de ese estudiante');
      }
      condiciones.push('p.estudiante_id = ?'); params.push(estudiante_id);
    } else {
      condiciones.push('p.estudiante_id IN (?)'); params.push(hijos);
    }
  } else if (estudiante_id) {
    condiciones.push('p.estudiante_id = ?'); params.push(estudiante_id);
  }

  if (estado) { condiciones.push('p.estado = ?'); params.push(estado); }
  if (concepto_id) { condiciones.push('p.concepto_id = ?'); params.push(concepto_id); }
  if (periodo_referencia) { condiciones.push('p.periodo_referencia LIKE ?'); params.push(`%${periodo_referencia}%`); }
  if (anio) { condiciones.push('YEAR(p.fecha_emision) = ?'); params.push(anio); }
  if (mes) { condiciones.push('MONTH(p.fecha_emision) = ?'); params.push(mes); }
  if (search) {
    condiciones.push('(e.nombre LIKE ? OR e.apellido LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const offset = (page - 1) * limit;
  const rows = await query(
    `SELECT p.*, c.nombre AS concepto_nombre, e.nombre AS estudiante_nombre, e.apellido AS estudiante_apellido,
            g.grado, g.seccion, t.nombre AS tutor_nombre
     FROM pagos p
     JOIN conceptos_pago c ON c.id = p.concepto_id
     JOIN estudiantes e ON e.id = p.estudiante_id
     LEFT JOIN matriculas m ON m.estudiante_id = e.id AND m.estado IN ('Activa','Pendiente')
     LEFT JOIN grados g ON g.id = m.grado_id
     LEFT JOIN tutores t ON t.id = e.tutor_id
     ${where} ORDER BY p.fecha_emision DESC, e.apellido LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );
  const total = await query(`SELECT COUNT(*) AS n FROM pagos p JOIN estudiantes e ON e.id = p.estudiante_id ${where}`, params);
  return { data: rows, pagination: { page: Number(page), limit: Number(limit), total: total[0].n } };
}

async function obtenerPorId(id) {
  const rows = await query(
    `SELECT p.*, c.nombre AS concepto_nombre, e.nombre AS estudiante_nombre, e.apellido AS estudiante_apellido, e.tutor_id
     FROM pagos p JOIN conceptos_pago c ON c.id = p.concepto_id JOIN estudiantes e ON e.id = p.estudiante_id
     WHERE p.id = ?`,
    [id]
  );
  if (!rows.length) throw new ApiError(404, 'NO_ENCONTRADO', 'Pago no encontrado');
  return rows[0];
}

async function resumen({ anio, mes }) {
  const anioEfectivo = anio || new Date().getFullYear();
  const mesEfectivo = mes || new Date().getMonth() + 1;
  const filas = await query(
    `SELECT estado, COUNT(*) AS cantidad, COALESCE(SUM(monto),0) AS total
     FROM pagos WHERE YEAR(fecha_emision) = ? AND MONTH(fecha_emision) = ?
     GROUP BY estado`,
    [anioEfectivo, mesEfectivo]
  );
  const resultado = { anio: anioEfectivo, mes: mesEfectivo, recaudado: 0, pendiente: 0, vencido: 0, cantidad: 0 };
  filas.forEach((f) => {
    const key = f.estado === 'Pagado' ? 'recaudado' : f.estado === 'Pendiente' ? 'pendiente' : f.estado === 'Vencido' ? 'vencido' : null;
    if (key) resultado[key] = Number(f.total);
    resultado.cantidad += Number(f.cantidad);
  });
  return resultado;
}

async function crear(data) {
  const { estudiante_id, concepto_id, periodo_referencia, monto, fecha_emision, fecha_vencimiento, metodo_pago } = data;
  const [estudiante] = await query('SELECT id FROM estudiantes WHERE id = ?', [estudiante_id]);
  if (!estudiante) throw new ApiError(400, 'INVALID_REFERENCE', 'El estudiante no existe');
  const [concepto] = await query('SELECT id, monto_sugerido FROM conceptos_pago WHERE id = ?', [concepto_id]);
  if (!concepto) throw new ApiError(400, 'INVALID_REFERENCE', 'El concepto de pago no existe');

  const montoFinal = monto != null ? monto : concepto.monto_sugerido;
  if (montoFinal == null) throw new ApiError(400, 'MONTO_REQUERIDO', 'El concepto no tiene monto sugerido: indique un monto');

  const fechaEmision = fecha_emision || new Date().toISOString().slice(0, 10);
  const nuevoPago = {
    fecha_pago: null,
    fecha_vencimiento: fecha_vencimiento || null,
  };
  const estado = calcularEstado(nuevoPago);

  const result = await query(
    'INSERT INTO pagos (estudiante_id, concepto_id, periodo_referencia, monto, fecha_emision, fecha_vencimiento, estado, metodo_pago) VALUES (?,?,?,?,?,?,?,?)',
    [estudiante_id, concepto_id, periodo_referencia || null, montoFinal, fechaEmision, fecha_vencimiento || null, estado, metodo_pago || null]
  );
  return obtenerPorId(result.insertId);
}

async function pagar(id, data) {
  const pago = await obtenerPorId(id);
  if (pago.estado === 'Pagado') throw new ApiError(400, 'YA_PAGADO', 'El pago ya fue registrado como pagado');
  const fechaPago = data.fecha_pago || new Date().toISOString().slice(0, 10);
  await query('UPDATE pagos SET fecha_pago = ?, metodo_pago = ?, estado = ? WHERE id = ?',
    [fechaPago, data.metodo_pago || null, 'Pagado', id]);
  return obtenerPorId(id);
}

async function actualizar(id, data) {
  const pago = await obtenerPorId(id);
  const campos = [];
  const params = [];
  if (data.estudiante_id) {
    const [e] = await query('SELECT id FROM estudiantes WHERE id = ?', [data.estudiante_id]);
    if (!e) throw new ApiError(400, 'INVALID_REFERENCE', 'El estudiante no existe');
    campos.push('estudiante_id = ?'); params.push(data.estudiante_id);
  }
  if (data.concepto_id) {
    const [c] = await query('SELECT id FROM conceptos_pago WHERE id = ?', [data.concepto_id]);
    if (!c) throw new ApiError(400, 'INVALID_REFERENCE', 'El concepto no existe');
    campos.push('concepto_id = ?'); params.push(data.concepto_id);
  }
  if (data.periodo_referencia !== undefined) { campos.push('periodo_referencia = ?'); params.push(data.periodo_referencia || null); }
  if (data.monto !== undefined) { campos.push('monto = ?'); params.push(data.monto); }
  if (data.fecha_emision !== undefined) { campos.push('fecha_emision = ?'); params.push(data.fecha_emision || null); }
  if (data.fecha_vencimiento !== undefined) { campos.push('fecha_vencimiento = ?'); params.push(data.fecha_vencimiento || null); }
  if (data.fecha_pago !== undefined) { campos.push('fecha_pago = ?'); params.push(data.fecha_pago || null); }
  if (data.metodo_pago !== undefined) { campos.push('metodo_pago = ?'); params.push(data.metodo_pago || null); }

  if (campos.length) {
    params.push(id);
    await query(`UPDATE pagos SET ${campos.join(', ')} WHERE id = ?`, params);
  }
  const actualizado = await obtenerPorId(id);
  const estado = calcularEstado(actualizado);
  if (actualizado.estado !== estado) {
    await query('UPDATE pagos SET estado = ? WHERE id = ?', [estado, id]);
    actualizado.estado = estado;
  }
  return actualizado;
}

async function eliminar(id) {
  await obtenerPorId(id);
  await query('DELETE FROM pagos WHERE id = ?', [id]);
  return { id };
}

module.exports = { listar, obtenerPorId, resumen, crear, pagar, actualizar, eliminar, calcularEstado };
