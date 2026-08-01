const cron = require('node-cron');
const { query } = require('../config/db');
const {
  crearNotificacion,
  notificacionExisteHoy,
} = require('../services/notificaciones.service');

async function obtenerUsuariosDeEstudiantes(estudianteIds) {
  if (!estudianteIds.length) return [];
  return query(
    `SELECT DISTINCT u.id, e.id AS estudiante_id
     FROM usuarios u JOIN estudiantes e ON e.tutor_id = u.tutor_id
     WHERE e.id IN (?)`,
    [estudianteIds]
  );
}

async function obtenerUsuariosSecretaria() {
  return query(
    `SELECT u.id FROM usuarios u JOIN roles r ON r.id = u.rol_id WHERE r.codigo = 'SECRETARIA'`
  );
}

async function tareaPagosVencidos() {
  const result = await query(
    `UPDATE pagos SET estado = 'Vencido'
     WHERE fecha_vencimiento < CURDATE() AND fecha_pago IS NULL AND estado <> 'Vencido'`
  );
  if (!result.affectedRows) return 0;

  const pagos = await query(
    `SELECT p.id, p.monto, p.periodo_referencia, p.estudiante_id, e.nombre, e.apellido
     FROM pagos p JOIN estudiantes e ON e.id = p.estudiante_id
     WHERE p.estado = 'Vencido' AND p.fecha_vencimiento < CURDATE() AND p.fecha_pago IS NULL`
  );
  const secretaria = await obtenerUsuariosSecretaria();
  let notificados = 0;

  for (const pago of pagos) {
    const titulo = 'Pago vencido';
    const mensaje = `${pago.nombre} ${pago.apellido} tiene un pago vencido de $${Number(pago.monto).toLocaleString('es-CO')}${pago.periodo_referencia ? ` (${pago.periodo_referencia})` : ''}`;
    const base = { tipoCodigo: 'PAGO_VENCIDO', titulo, mensaje, referenciaTabla: 'pagos', referenciaId: pago.id };

    const tutores = await obtenerUsuariosDeEstudiantes([pago.estudiante_id]);
    for (const u of tutores) {
      if (await notificacionExisteHoy({ ...base, usuarioId: u.id, referenciaId: pago.id })) continue;
      await crearNotificacion({ ...base, usuarioId: u.id });
      notificados += 1;
    }
    for (const u of secretaria) {
      if (await notificacionExisteHoy({ ...base, usuarioId: u.id, referenciaId: pago.id })) continue;
      await crearNotificacion({ ...base, usuarioId: u.id });
      notificados += 1;
    }
  }
  return notificados;
}

async function tareaPagosProximos() {
  const pagos = await query(
    `SELECT p.id, p.monto, p.periodo_referencia, p.fecha_vencimiento, p.estudiante_id, e.nombre, e.apellido
     FROM pagos p JOIN estudiantes e ON e.id = p.estudiante_id
     WHERE p.fecha_pago IS NULL AND p.estado = 'Pendiente'
       AND p.fecha_vencimiento BETWEEN CURDATE() AND (CURDATE() + INTERVAL 3 DAY)`
  );
  if (!pagos.length) return 0;
  const secretaria = await obtenerUsuariosSecretaria();
  let notificados = 0;

  for (const pago of pagos) {
    const titulo = 'Pago próximo a vencer';
    const mensaje = `${pago.nombre} ${pago.apellido} tiene un pago de $${Number(pago.monto).toLocaleString('es-CO')} que vence el ${pago.fecha_vencimiento}`;
    const base = { tipoCodigo: 'PAGO_PROXIMO', titulo, mensaje, referenciaTabla: 'pagos', referenciaId: pago.id };

    const tutores = await obtenerUsuariosDeEstudiantes([pago.estudiante_id]);
    for (const u of tutores) {
      if (await notificacionExisteHoy({ ...base, usuarioId: u.id, referenciaId: pago.id })) continue;
      await crearNotificacion({ ...base, usuarioId: u.id });
      notificados += 1;
    }
    for (const u of secretaria) {
      if (await notificacionExisteHoy({ ...base, usuarioId: u.id, referenciaId: pago.id })) continue;
      await crearNotificacion({ ...base, usuarioId: u.id });
      notificados += 1;
    }
  }
  return notificados;
}

async function tareaInasistencias() {
  const anio = new Date().getFullYear();
  const mes = new Date().getMonth() + 1;
  const estudiantes = await query(
    `SELECT a.estudiante_id, COUNT(*) AS ausencias, e.nombre, e.apellido
     FROM asistencias a JOIN estudiantes e ON e.id = a.estudiante_id
     WHERE a.estado = 'Ausente' AND YEAR(a.fecha) = ? AND MONTH(a.fecha) = ?
     GROUP BY a.estudiante_id, e.nombre, e.apellido
     HAVING COUNT(*) >= 3`,
    [anio, mes]
  );
  if (!estudiantes.length) return 0;
  const secretaria = await obtenerUsuariosSecretaria();
  let notificados = 0;

  for (const est of estudiantes) {
    const titulo = 'Inasistencias sin justificar';
    const mensaje = `${est.nombre} ${est.apellido} acumula ${est.ausencias} ausencias sin justificar en este mes`;
    const base = { tipoCodigo: 'INASISTENCIA', titulo, mensaje, referenciaTabla: 'estudiantes', referenciaId: est.estudiante_id };
    for (const u of secretaria) {
      if (await notificacionExisteHoy({ ...base, usuarioId: u.id, referenciaId: est.estudiante_id })) continue;
      await crearNotificacion({ ...base, usuarioId: u.id });
      notificados += 1;
    }
  }
  return notificados;
}

async function ejecutarTareasDiarias() {
  const resumen = {};
  try { resumen.pagosVencidos = await tareaPagosVencidos(); } catch (e) { console.error('[job] pagosVencidos:', e); }
  try { resumen.pagosProximos = await tareaPagosProximos(); } catch (e) { console.error('[job] pagosProximos:', e); }
  try { resumen.inasistencias = await tareaInasistencias(); } catch (e) { console.error('[job] inasistencias:', e); }
  console.log(`[job] Tareas diarias ejecutadas: ${JSON.stringify(resumen)}`);
  return resumen;
}

function iniciarJob() {
  if (process.env.CRON_ENABLED === 'false') {
    console.log('[job] Cron deshabilitado (CRON_ENABLED=false)');
    return;
  }
  cron.schedule('0 6 * * *', async () => {
    console.log('[job] Ejecutando tareas programadas (6:00)');
    await ejecutarTareasDiarias();
  });
  console.log('[job] Cron programado: todos los días a las 06:00');
}

module.exports = { ejecutarTareasDiarias, iniciarJob, tareaPagosVencidos, tareaPagosProximos, tareaInasistencias };
