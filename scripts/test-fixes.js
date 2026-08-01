require('dotenv').config();
const { query } = require('../src/config/db');

const estudiantesSvc = require('../src/modules/estudiantes/estudiantes.service');
const pagosSvc = require('../src/modules/pagos/pagos.service');
const gradosSvc = require('../src/modules/grados/grados.service');
const materiasSvc = require('../src/modules/materias/materias.service');
const horariosSvc = require('../src/modules/horarios/horarios.service');
const notasSvc = require('../src/modules/notas/notas.service');
const asistenciasSvc = require('../src/modules/asistencias/asistencias.service');
const matriculasSvc = require('../src/modules/matriculas/matriculas.service');
const usuariosSvc = require('../src/modules/usuarios/usuarios.service');
const notificacionesSvc = require('../src/modules/notificaciones/notificaciones.service');
const notifSvc = require('../src/services/notificaciones.service');

const ADMIN = { rolCodigo: 'ADMIN', personId: 1, personType: 'personal_administrativo' };
const exitos = [];
const fallos = [];

function ok(nombre) { exitos.push(nombre); console.log(`  OK   ${nombre}`); }
function fail(nombre, err) {
  fallos.push(nombre);
  console.log(`  FAIL ${nombre}: ${err.message}`);
  if (err.sql) console.log('       SQL:', err.sql);
}

async function main() {
  const anio = await query(`SELECT id FROM anios_lectivos WHERE estado='Activo' ORDER BY anio DESC LIMIT 1`);
  const anioId = anio[0].id;
  const ids = {
    periodo1: (await query('SELECT id FROM periodos_academicos WHERE anio_lectivo_id=? AND numero=1', [anioId]))[0].id,
    estudiante: (await query('SELECT id FROM estudiantes ORDER BY id LIMIT 1'))[0].id,
    materia: (await query('SELECT id FROM materias ORDER BY id LIMIT 1'))[0].id,
    grado: (await query('SELECT id FROM grados ORDER BY id LIMIT 1'))[0].id,
    profesor: (await query('SELECT id FROM profesores ORDER BY id LIMIT 1'))[0].id,
    especialidad: (await query('SELECT id FROM especialidades ORDER BY id LIMIT 1'))[0].id,
    concepto: (await query('SELECT id, monto_sugerido FROM conceptos_pago ORDER BY id LIMIT 1'))[0],
    adminUser: (await query('SELECT id FROM usuarios WHERE rol_id=(SELECT id FROM roles WHERE codigo="ADMIN")'))[0].id,
    rolTutor: (await query('SELECT id FROM roles WHERE codigo="TUTOR"'))[0].id,
    rolAdmin: (await query('SELECT id FROM roles WHERE codigo="ADMIN"'))[0].id,
    tutor: (await query('SELECT id FROM tutores ORDER BY id LIMIT 1'))[0].id,
  };

  console.log('\n[1] estudiantes.listar (GROUP BY / only_full_group_by)');
  try {
    const r = await estudiantesSvc.listar({ limit: 3 }, ADMIN);
    if (r.data.length >= 0 && r.pagination.total >= 0) ok('listar devuelve data + pagination');
    else fail('listar', new Error('respuesta inesperada'));
  } catch (e) { fail('listar', e); }

  console.log('\n[2] estudiantes.ficha (run() -> matricula no null)');
  try {
    const f = await estudiantesSvc.ficha(ids.estudiante);
    if (f.matricula && f.matricula.id) ok(`ficha matricula = ${f.matricula.id} (grado ${f.matricula.grado})`);
    else fail('ficha', new Error(`matricula es ${JSON.stringify(f.matricula)}`));
  } catch (e) { fail('ficha', e); }

  console.log('\n[3] pagos.crear + pagar (INSERT result.insertId)');
  let idPago;
  try {
    const p = await pagosSvc.crear({
      estudiante_id: ids.estudiante, concepto_id: ids.concepto.id,
      periodo_referencia: 'TEST-FIXES', monto: ids.concepto.monto_sugerido ?? 1000,
      fecha_vencimiento: '2030-12-31',
    });
    idPago = p.id;
    ok(`crear pago id=${p.id}`);
    const pg = await pagosSvc.pagar(p.id, { metodo_pago: 'Efectivo' });
    if (pg.estado === 'Pagado') ok('pagar pago -> Pagado');
    else fail('pagar', new Error(`estado ${pg.estado}`));
  } catch (e) { fail('pagos.crear', e); }

  console.log('\n[4] grados.crear (INSERT result.insertId)');
  let idGrado;
  try {
    const g = await gradosSvc.crear({ grado: 'TEST', nivel: 'Prueba', seccion: 'Z', capacidad: 10 });
    idGrado = g.id;
    ok(`crear grado id=${g.id}`);
  } catch (e) { fail('grados.crear', e); }

  console.log('\n[5] materias.crear (INSERT result.insertId)');
  let idMateria;
  try {
    const m = await materiasSvc.crear({ nombre: 'Materia Test Fixes', codigo: 'TSTFIX' });
    idMateria = m.id;
    ok(`crear materia id=${m.id}`);
  } catch (e) { fail('materias.crear', e); }

  console.log('\n[6] horarios.crear (INSERT result.insertId)');
  let idHorario;
  try {
    const h = await horariosSvc.crear({
      materia_id: idMateria, profesor_id: ids.profesor, grado_id: ids.grado,
      anio_lectivo_id: anioId, dia: 'Sábado', hora_inicio: '20:00', hora_fin: '21:00', aula: 'TEST-A',
    });
    idHorario = h.id;
    ok(`crear horario id=${h.id}`);
  } catch (e) { fail('horarios.crear', e); }

  console.log('\n[7] notas.crear (INSERT result.insertId + notificarNotaBaja)');
  let idNota;
  try {
    const n = await notasSvc.crear({
      estudiante_id: ids.estudiante, materia_id: idMateria, periodo_id: ids.periodo1, nota: 2.0, porcentaje: 100,
    }, ADMIN);
    idNota = n.id;
    ok(`crear nota id=${n.id} (baja -> notifica)`);
  } catch (e) { fail('notas.crear', e); }

  console.log('\n[8] asistencias.crearMasivo (INSERT result.insertId)');
  let idAsistencia;
  try {
    const r = await asistenciasSvc.crearMasivo({
      materia_id: idMateria, fecha: '2026-07-31', registros: [{ estudiante_id: ids.estudiante, estado: 'Presente' }],
    }, ADMIN);
    idAsistencia = r.guardados[0].id;
    ok(`crear asistencia id=${idAsistencia}`);
  } catch (e) { fail('asistencias.crearMasivo', e); }

  console.log('\n[9] matriculas.crear (conn.query SELECT + capacity run())');
  let idAnioTest;
  let idMatricula;
  try {
    const result = await query('INSERT INTO anios_lectivos (anio, fecha_inicio, fecha_fin, estado) VALUES (?,?,?,?)',
      [2027, '2027-01-25', '2027-11-20', 'Inactivo']);
    idAnioTest = result.insertId;
    const m = await matriculasSvc.crear({
      estudiante_id: ids.estudiante, grado_id: ids.grado, anio_lectivo_id: idAnioTest, estado: 'Pendiente',
    }, ADMIN);
    idMatricula = m.id;
    ok(`crear matrícula id=${m.id} (año test 2027)`);
    const dup = await matriculasSvc.crear({
      estudiante_id: ids.estudiante, grado_id: ids.grado, anio_lectivo_id: idAnioTest, estado: 'Pendiente',
    }, ADMIN).catch((e) => e);
    if (dup instanceof Error && dup.status === 409) ok('matrícula duplicada -> 409');
    else fail('matricula duplicada', dup instanceof Error ? new Error(`status=${dup.status}`) : new Error('no lanzó'));
  } catch (e) { fail('matriculas.crear', e); }

  console.log('\n[10] usuarios.crear (conn.query SELECT fixes)');
  let idUser;
  try {
    const u = await usuariosSvc.crear({
      username: 'tutor_testfix', password: 'Test123!', rol_id: ids.rolTutor, tutor_id: ids.tutor,
    });
    idUser = u.id;
    ok(`crear usuario id=${u.id} rol TUTOR`);
  } catch (e) { fail('usuarios.crear', e); }

  console.log('\n[11] notificaciones: crearNotificacion + contarNoLeidas (run() INSERT/SELECT)');
  let idNotif;
  try {
    idNotif = await notifSvc.crearNotificacion({
      tipoCodigo: 'GENERAL', usuarioId: ids.adminUser,
      titulo: 'Test fixes', mensaje: 'Notificación de prueba',
      referenciaTabla: 'pagos', referenciaId: idPago ?? 1,
    });
    ok(`crear notificación id=${idNotif}`);
    const cnt = await notificacionesSvc.contarNoLeidas(ids.adminUser);
    ok(`contarNoLeidas -> ${cnt.no_leidas}`);
    const existe = await notifSvc.notificacionExisteHoy({ tipoCodigo: 'GENERAL', usuarioId: ids.adminUser, referenciaId: idPago ?? 1 });
    if (typeof existe === 'boolean') ok(`notificacionExisteHoy -> ${existe}`);
    else fail('notificacionExisteHoy', new Error('no devolvió boolean'));
  } catch (e) { fail('notificaciones', e); }

  console.log('\n[12] marcarTodasLeidas (UPDATE result.affectedRows)');
  try {
    const r = await notificacionesSvc.marcarTodasLeidas(ids.adminUser);
    ok(`marcarTodasLeidas -> ${JSON.stringify(r)}`);
  } catch (e) { fail('marcarTodasLeidas', e); }

  console.log('\n[13] job tareaPagosVencidos (UPDATE result.affectedRows)');
  try {
    const job = require('../src/jobs/generarNotificaciones.job');
    const n = await job.tareaPagosVencidos();
    ok(`tareaPagosVencidos -> ${n} notificados`);
  } catch (e) { fail('tareaPagosVencidos', e); }

  // limpieza
  console.log('\n[limpieza]');
  const limpiezas = [
    ['DELETE FROM pagos WHERE periodo_referencia=?', ['TEST-FIXES']],
    ['DELETE FROM horarios WHERE id=?', [idHorario]],
    ['DELETE FROM asistencias WHERE id=?', [idAsistencia]],
    ['DELETE FROM notas WHERE id=?', [idNota]],
    ['DELETE FROM matriculas WHERE id=?', [idMatricula]],
    ['DELETE FROM anios_lectivos WHERE id=?', [idAnioTest]],
    ['DELETE FROM usuarios WHERE id=?', [idUser]],
    ['DELETE FROM notificaciones WHERE id=?', [idNotif]],
    ['DELETE FROM materias WHERE id=?', [idMateria]],
    ['DELETE FROM grados WHERE id=?', [idGrado]],
    ['DELETE FROM materias_profesores WHERE materia_id=?', [idMateria]],
  ];
  for (const [sql, p] of limpiezas) {
    if (p[0] == null) continue;
    try { await query(sql, p); } catch (e) { console.log('  limpieza omitida:', e.message); }
  }
  console.log('  limpieza completada');

  console.log(`\n========== RESUMEN: ${exitos.length} OK / ${fallos.length} FAIL ==========`);
  if (fallos.length) process.exit(1);
  process.exit(0);
}

main().catch((e) => {
  console.error('Error global:', e);
  process.exit(1);
});
