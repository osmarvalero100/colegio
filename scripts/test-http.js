const BASE = 'http://localhost:3000/api';
const exitos = [];
const fallos = [];

async function api(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  return { status: res.status, data };
}

function ok(nombre) { exitos.push(nombre); console.log(`  OK   ${nombre}`); }
function fail(nombre, detalle) { fallos.push(nombre); console.log(`  FAIL ${nombre}: ${detalle}`); }
function expect(nombre, cond, detalle) {
  if (cond) ok(nombre);
  else fail(nombre, detalle);
}

async function login(username, password) {
  const r = await api('POST', '/auth/login', { body: { username, password } });
  return { status: r.status, token: r.data?.token, rol: r.data?.user?.rolCodigo || r.data?.user?.rol };
}

(async () => {
  console.log('=== LOGIN todos los roles ===');
  const creds = [
    ['admin', 'Admin123!', 'ADMIN'],
    ['secretaria', 'Secretaria123!', 'SECRETARIA'],
    ['profesor', 'Demo123!', 'PROFESOR'],
    ['estudiante', 'Demo123!', 'ESTUDIANTE'],
    ['tutor', 'Demo123!', 'TUTOR'],
  ];
  const tokens = {};
  for (const [u, p, rol] of creds) {
    const r = await login(u, p);
    if (r.status === 200 && r.token) { tokens[u] = r.token; ok(`login ${u} -> ${r.rol}`); }
    else fail(`login ${u}`, `status ${r.status}`);
  }

  console.log('\n=== GET estudiantes (GROUP BY fix) ===');
  const le = await api('GET', '/estudiantes?limit=3', { token: tokens.admin });
  expect('GET /estudiantes admin 200', le.status === 200, `status ${le.status}: ${JSON.stringify(le.data).slice(0, 120)}`);
  expect('  con matricula_estado', le.data?.data?.[0]?.matricula_estado != null, JSON.stringify(le.data?.data?.[0]).slice(0, 120));

  console.log('\n=== GET estudiantes/1/ficha (run fix -> matricula) ===');
  const ficha = await api('GET', '/estudiantes/1/ficha', { token: tokens.admin });
  expect('GET /estudiantes/1/ficha matricula no null', ficha.status === 200 && ficha.data?.matricula?.id, `status ${ficha.status}, matricula=${JSON.stringify(ficha.data?.matricula)}`);

  console.log('\n=== Permisos: PROFESOR no ve /estudiantes ===');
  const lp = await api('GET', '/estudiantes', { token: tokens.profesor });
  expect('PROFESOR /estudiantes -> 403', lp.status === 403, `status ${lp.status}`);

  console.log('\n=== GET pagos/resumen (ya funcionaba) ===');
  const resumen = await api('GET', '/pagos/resumen?anio=2026&mes=7', { token: tokens.admin });
  expect('GET /pagos/resumen 200', resumen.status === 200, `status ${resumen.status}`);
  if (resumen.status === 200) ok(`  recaudado=${resumen.data.recaudado} pendiente=${resumen.data.pendiente}`);

  console.log('\n=== POST pagos (DML fix) + DELETE ===');
  const pago = await api('POST', '/pagos', { token: tokens.admin, body: {
    estudiante_id: 1, concepto_id: 1, periodo_referencia: 'TEST-HTTP', monto: 5000, fecha_vencimiento: '2030-12-31',
  } });
  const idPago = pago.data?.id;
  expect('POST /pagos 201', pago.status === 201, `status ${pago.status}: ${JSON.stringify(pago.data)}`);
  if (idPago) {
    const del = await api('DELETE', `/pagos/${idPago}`, { token: tokens.admin });
    expect('DELETE pago test', del.status === 200, `status ${del.status}`);
  }

  console.log('\n=== POST grados (DML fix) + DELETE ===');
  const grado = await api('POST', '/grados', { token: tokens.admin, body: { grado: 'TEST', nivel: 'Prueba', seccion: 'Z', capacidad: 10 } });
  const idGrado = grado.data?.id;
  expect('POST /grados 201', grado.status === 201, `status ${grado.status}: ${JSON.stringify(grado.data)}`);
  if (idGrado) {
    const del = await api('DELETE', `/grados/${idGrado}`, { token: tokens.admin });
    expect('DELETE grado test', del.status === 200, `status ${del.status}`);
  }

  console.log('\n=== POST /matriculas duplicada -> 409 (conn.query fix) ===');
  const mat = await api('POST', '/matriculas', { token: tokens.admin, body: {
    estudiante_id: 1, grado_id: 1, anio_lectivo_id: 1, estado: 'Pendiente',
  } });
  expect('POST /matriculas duplicada -> 409', mat.status === 409, `status ${mat.status}: ${JSON.stringify(mat.data)}`);

  console.log('\n=== Tutor: solo ve pagos de sus hijos ===');
  const tp = await api('GET', '/pagos?limit=2', { token: tokens.tutor });
  expect('TUTOR /pagos 200', tp.status === 200, `status ${tp.status}`);

  console.log('\n=== Notificaciones count (TUTOR) ===');
  const nc = await api('GET', '/notificaciones/no-leidas/count', { token: tokens.tutor });
  expect('TUTOR count no-leidas', nc.status === 200, `status ${nc.status}: ${JSON.stringify(nc.data)}`);

  console.log('\n=== Perfil (TUTOR estudiante/profesor) ===');
  const me = await api('GET', '/auth/me', { token: tokens.tutor });
  expect('GET /auth/me TUTOR', me.status === 200, `status ${me.status}: ${JSON.stringify(me.data)}`);

  console.log(`\n========== HTTP RESUMEN: ${exitos.length} OK / ${fallos.length} FAIL ==========`);
  process.exit(fallos.length ? 1 : 0);
})().catch((e) => { console.error('Error global:', e); process.exit(1); });
