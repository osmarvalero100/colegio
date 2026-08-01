/*
 * Generador del dataset demo (SEED) para el ERP Colegio San Rafael.
 *
 * Uso:  node scripts/generar-seed.js
 *
 * Genera una sección de INSERTs al final de cues-colegio-final.sql
 * (idempotente: si el marcador ya existe, no duplica el bloque).
 *
 * El bloque usa IDs explícitos y deterministas para que las claves
 * foráneas coincidan con los catálogos ya insertados por el schema
 * (roles 1-5, especialidades 1-6, conceptos_pago 1-3,
 *  tipos_notificacion 1-6, anios_lectivos id 1, periodos 1-4).
 */

const fs = require('fs');
const path = require('path');

const SQL_FILE = path.join(__dirname, '..', '..', 'cues-colegio-final.sql');
const MARKER = '-- =====================================================================\n-- SEED: DATASET DEMO';
const HOY = '2026-07-31';

const HASH_ADMIN = '$2b$10$QQIyWBJdh7CemKbUqpTOPu2u3oqqZgJxr4qK/w1ulIl6mitvjROJu';
const HASH_SECRETARIA = '$2b$10$0LAHGMkdZr4vLhWDvPU.FOV2VwgTRa/pJ6UqEWKEmw4kec6uP7qBS';
const HASH_DEMO = '$2b$10$n/H9XWMmMLq7WKohhv4I/O.GLYvAxg/FSVlyQStGgxagxqD3bF9x.';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260731);

const grados = [
  { grado: '6°', nivel: 'Bachillerato', seccion: 'A', capacidad: 40 },
  { grado: '6°', nivel: 'Bachillerato', seccion: 'B', capacidad: 40 },
  { grado: '7°', nivel: 'Bachillerato', seccion: 'A', capacidad: 40 },
  { grado: '8°', nivel: 'Bachillerato', seccion: 'A', capacidad: 40 },
  { grado: '9°', nivel: 'Bachillerato', seccion: 'A', capacidad: 40 },
  { grado: '9°', nivel: 'Bachillerato', seccion: 'B', capacidad: 40 },
  { grado: '10°', nivel: 'Bachillerato', seccion: 'A', capacidad: 40 },
  { grado: '11°', nivel: 'Bachillerato', seccion: 'A', capacidad: 40 },
];

const materias = [
  ['Matemáticas', 'MAT-01'],
  ['Lengua Castellana', 'LEN-01'],
  ['Ciencias Naturales', 'CN-01'],
  ['Inglés', 'ING-01'],
  ['Educación Física', 'EF-01'],
  ['Artes', 'ART-01'],
  ['Ciencias Sociales', 'CS-01'],
  ['Tecnología', 'TEC-01'],
  ['Filosofía', 'FIL-01'],
  ['Música', 'MUS-01'],
];

const profesores = [
  ['Ana María', 'Restrepo', 1],
  ['Carlos Eduardo', 'Gómez', 2],
  ['Lucía Fernanda', 'Torres', 3],
  ['Jorge Alberto', 'Ramírez', 4],
  ['Paula Andrea', 'Moreno', 5],
  ['Andrés Felipe', 'Herrera', 6],
  ['Diana Carolina', 'Peña', 2],
  ['Sergio Alejandro', 'Castro', 3],
];

const materiasProfesores = [
  [1, 1], [2, 2], [2, 7], [3, 3], [3, 8], [4, 4],
  [5, 5], [6, 6], [7, 2], [8, 8], [9, 7], [10, 6],
];

const tutores = [
  ['Patricia Ruiz', '3014458820', 'patricia.ruiz@gmail.com'],
  ['José Luis Cárdenas', '3105567741', 'jl.cardenas@hotmail.com'],
  ['María Elena Soto', '3117789032', 'maria.soto@gmail.com'],
  ['Fernando Quintana', '3124456623', 'fernando.quintana@outlook.com'],
  ['Gloria Amparo Vega', '3158891234', 'gloria.vega@gmail.com'],
  ['Ricardo Peñaloza', '3001123345', 'ricardo.penaloza@hotmail.com'],
  ['Claudia Jiménez', '3016654321', 'claudia.jimenez@gmail.com'],
  ['Héctor Duarte', '3109988776', 'hector.duarte@outlook.com'],
  ['Silvia Pineda', '3153322110', 'silvia.pineda@gmail.com'],
  ['Martín Salcedo', '3005566778', 'martin.salcedo@hotmail.com'],
];

// estudiante: [nombre, apellido, fecha_nacimiento, tutor_id]
const estudiantes = [
  ['Sofía', 'Martínez', '2014-03-12', 1],
  ['Samuel', 'Restrepo', '2014-07-25', 2],
  ['Valentina', 'Cifuentes', '2014-01-30', 3],
  ['Mateo', 'Álvarez', '2013-11-05', 4],
  ['Isabella', 'García', '2014-05-18', 5],
  ['Nicolás', 'Mendoza', '2013-09-22', 6],
  ['Mariana', 'Salazar', '2013-12-01', 7],
  ['Sebastián', 'Vargas', '2013-04-14', 8],
  ['Camila', 'Rojas', '2012-08-09', 9],
  ['Andrés', 'Cano', '2012-02-27', 10],
  ['Gabriela', 'Suárez', '2012-10-19', 1],
  ['Julián', 'Pardo', '2011-06-07', 1],
  ['Daniela', 'Orozco', '2011-03-16', 2],
  ['Felipe', 'Bermúdez', '2011-12-23', 3],
  ['Antonia', 'Mejía', '2011-07-11', 4],
  ['Emilio', 'Ríos', '2010-09-03', 5],
  ['Ximena', 'Castillo', '2010-05-28', 6],
  ['Lucas', 'Hurtado', '2009-01-21', 7],
  ['Salomé', 'Duque', '2009-08-15', 8],
  ['Tomás', 'Londoño', '2009-11-30', 9],
  ['Paula', 'Aguilar', '2009-04-08', 10],
  ['Juan', 'Espinosa', '2008-10-02', 1],
  ['Laura', 'Montoya', '2008-06-19', 2],
  ['David', 'Zapata', '2008-02-13', 3],
  ['María José', 'Rendón', '2008-12-06', 4],
];

// grado de cada estudiante (1-based id de grados)
const gradoPorEstudiante = [
  1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 5, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8,
];

const personalAdministrativo = [
  ['Carlos Andrés', 'Mendoza', 'rector@sanrafael.edu.co', '3001112233', 'Rectoría'],
  ['María Fernanda', 'Ospina', 'secretaria@sanrafael.edu.co', '3002223344', 'Secretaría académica'],
];

const MESES = ['Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio'];

const slots = [
  ['07:00:00', '08:00:00'],
  ['08:00:00', '09:00:00'],
  ['09:00:00', '10:00:00'],
  ['10:00:00', '11:00:00'],
  ['11:00:00', '12:00:00'],
  ['13:00:00', '14:00:00'],
];

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

const profesorDeMateria = {};
for (const [m, p] of materiasProfesores) {
  if (!(m in profesorDeMateria)) profesorDeMateria[m] = p;
}

const lineas = [];
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

// materia que recibe cada grado (rotación base de materias 1..7)
function materiaDeGrado(gradoId, offset = 0) {
  return ((offset + (gradoId - 1) * 3) % 7) + 1;
}

// ---------------- NOTAS ----------------
// Nota determinista por (estudiante, materia): ~70% aprobada, 30% baja.
function notaPara(s, m) {
  const r = rand();
  if ((s + m) % 3 === 0) return (1.5 + r * 1.4).toFixed(1); // baja (1.5-2.9)
  return (3.0 + r * 2.0).toFixed(1); // aprobada (3.0-5.0)
}

// ---------------- ASISTENCIAS ----------------
const fechasJulio = ['2026-07-06', '2026-07-07', '2026-07-08', '2026-07-09', '2026-07-10',
  '2026-07-13', '2026-07-14', '2026-07-15', '2026-07-16', '2026-07-17',
  '2026-07-20', '2026-07-21'];
const ausentistas = [3, 12, 22]; // estudiantes con 4 ausencias en julio (disparan INASISTENCIA)
const diasAusente = { 3: [0, 1, 2, 3], 12: [0, 1, 2, 3], 22: [0, 1, 2, 3] };

function estadoAsistencia(s, idx) {
  if (diasAusente[s] && diasAusente[s].includes(idx)) return 'Ausente';
  const r = rand();
  if (r < 0.85) return 'Presente';
  if (r < 0.94) return 'Tarde';
  return 'Ausente';
}

// ---------------- PAGOS ----------------
function estadoPago({ fecha_pago, fecha_vencimiento }) {
  if (fecha_pago) return 'Pagado';
  if (fecha_vencimiento && fecha_vencimiento < HOY) return 'Vencido';
  return 'Pendiente';
}

function configPension(s, m) {
  const emision = `2026-${String(m + 2).padStart(2, '0')}-01`;
  if (m <= 3) {
    if ((s + m) % 3 === 0) {
      return { emision, vencimiento: `2026-${String(m + 2).padStart(2, '0')}-10`, fecha_pago: null, metodo: null };
    }
    return { emision, vencimiento: `2026-${String(m + 2).padStart(2, '0')}-10`, fecha_pago: `2026-${String(m + 2).padStart(2, '0')}-05`, metodo: 'Efectivo' };
  }
  if ((s + m) % 4 === 0) {
    return { emision, vencimiento: '2026-08-10', fecha_pago: null, metodo: null };
  }
  return { emision, vencimiento: `2026-${String(m + 2).padStart(2, '0')}-10`, fecha_pago: `2026-${String(m + 2).padStart(2, '0')}-05`, metodo: 'Transferencia' };
}

// =====================================================================
// CONSTRUCCIÓN DEL SQL
// =====================================================================

lineas.push(MARKER);
lineas.push('-- Generado con backend/scripts/generar-seed.js (dataset determinista).');
lineas.push('-- =====================================================================');
lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- GRADOS');
lineas.push('-- ---------------------------------------------------------------');
grados.forEach((g, i) => {
  lineas.push(`INSERT INTO grados (id, grado, nivel, seccion, capacidad) VALUES (${i + 1}, ${q(g.grado)}, ${q(g.nivel)}, ${q(g.seccion)}, ${g.capacidad});`);
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- MATERIAS');
lineas.push('-- ---------------------------------------------------------------');
materias.forEach(([nombre, codigo], i) => {
  lineas.push(`INSERT INTO materias (id, nombre, codigo) VALUES (${i + 1}, ${q(nombre)}, ${q(codigo)});`);
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- PROFESORES');
lineas.push('-- ---------------------------------------------------------------');
profesores.forEach(([nombre, apellido, esp], i) => {
  const email = `${nombre.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}.${apellido.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}@sanrafael.edu.co`;
  const telefono = `3${String(100000000 + i * 1379341).slice(0, 9)}`;
  lineas.push(`INSERT INTO profesores (id, nombre, apellido, email, telefono, especialidad_id) VALUES (${i + 1}, ${q(nombre)}, ${q(apellido)}, ${q(email)}, ${q(telefono)}, ${esp});`);
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- MATERIAS-PROFESORES');
lineas.push('-- ---------------------------------------------------------------');
materiasProfesores.forEach(([m, p], i) => {
  lineas.push(`INSERT INTO materias_profesores (id, materia_id, profesor_id) VALUES (${i + 1}, ${m}, ${p});`);
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- TUTORES');
lineas.push('-- ---------------------------------------------------------------');
tutores.forEach(([nombre, telefono, email], i) => {
  lineas.push(`INSERT INTO tutores (id, nombre, telefono, email) VALUES (${i + 1}, ${q(nombre)}, ${q(telefono)}, ${q(email)});`);
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- ESTUDIANTES');
lineas.push('-- ---------------------------------------------------------------');
estudiantes.forEach(([nombre, apellido, nacimiento, tutorId], i) => {
  const id = i + 1;
  const email = `${nombre.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}.${apellido.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}@est.sanrafael.edu.co`;
  lineas.push(`INSERT INTO estudiantes (id, nombre, apellido, fecha_nacimiento, direccion, telefono, email, tutor_id) VALUES (${id}, ${q(nombre)}, ${q(apellido)}, ${q(nacimiento)}, ${q(`Cra 12 # 5-23, Bogotá`)}, ${q(`3${String(200000000 + id * 1173561).slice(0, 9)}`)}, ${q(email)}, ${tutorId});`);
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- PERSONAL ADMINISTRATIVO');
lineas.push('-- ---------------------------------------------------------------');
personalAdministrativo.forEach(([nombre, apellido, email, telefono, cargo], i) => {
  lineas.push(`INSERT INTO personal_administrativo (id, nombre, apellido, email, telefono, cargo) VALUES (${i + 1}, ${q(nombre)}, ${q(apellido)}, ${q(email)}, ${q(telefono)}, ${q(cargo)});`);
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- USUARIOS (claves demo; ver PROMPT/guía)');
lineas.push('--   admin -> Admin123!   secretaria -> Secretaria123!   resto -> Demo123!');
lineas.push('-- ---------------------------------------------------------------');
lineas.push(`INSERT INTO usuarios (id, username, password, rol_id, personal_administrativo_id) VALUES (1, 'admin', '${HASH_ADMIN}', 1, 1);`);
lineas.push(`INSERT INTO usuarios (id, username, password, rol_id, personal_administrativo_id) VALUES (2, 'secretaria', '${HASH_SECRETARIA}', 2, 2);`);
lineas.push(`INSERT INTO usuarios (id, username, password, rol_id, profesor_id) VALUES (3, 'profesor', '${HASH_DEMO}', 3, 1);`);
lineas.push(`INSERT INTO usuarios (id, username, password, rol_id, estudiante_id) VALUES (4, 'estudiante', '${HASH_DEMO}', 4, 1);`);
lineas.push(`INSERT INTO usuarios (id, username, password, rol_id, tutor_id) VALUES (5, 'tutor', '${HASH_DEMO}', 5, 1);`);

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- MATRÍCULAS (todas en el año lectivo 2026 = anio_lectivo_id 1)');
lineas.push('-- ---------------------------------------------------------------');
const matriculaEstado = (id) => (id === 5 ? 'Pendiente' : id === 20 ? 'Retirada' : 'Activa');
estudiantes.forEach((_, i) => {
  const id = i + 1;
  lineas.push(`INSERT INTO matriculas (id, estudiante_id, grado_id, anio_lectivo_id, fecha_matricula, estado) VALUES (${id}, ${id}, ${gradoPorEstudiante[i]}, 1, '2026-01-15', '${matriculaEstado(id)}');`);
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- HORARIOS (semana tipo por grado, aula Salón {grado}-{bloque})');
lineas.push('-- ---------------------------------------------------------------');
const horarioRows = [];
grados.forEach((g, gi) => {
  const gradoId = gi + 1;
  DIAS.forEach((dia, d) => {
    slots.forEach(([hi, hf], s) => {
      const materiaId = materiaDeGrado(gradoId, d * 7 + s);
      horarioRows.push(`INSERT INTO horarios (materia_id, profesor_id, grado_id, anio_lectivo_id, dia, hora_inicio, hora_fin, aula) VALUES (${materiaId}, ${profesorDeMateria[materiaId]}, ${gradoId}, 1, ${q(dia)}, ${q(hi)}, ${q(hf)}, ${q(`Salón ${gradoId}-${s + 1}`)});`);
    });
  });
});
horarioRows.forEach((r) => lineas.push(r));

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- NOTAS (periodos 1 y 2; porcentaje 100 por nota)');
lineas.push('-- ---------------------------------------------------------------');
let notaId = 0;
const notasInsert = [];
const notasById = {};
estudiantes.forEach((_, i) => {
  const s = i + 1;
  for (let m = 1; m <= 7; m += 1) {
    for (let p = 1; p <= 2; p += 1) {
      notaId += 1;
      const nota = notaPara(s, m);
      notasInsert.push(`INSERT INTO notas (id, estudiante_id, materia_id, periodo_id, nota, porcentaje, observaciones) VALUES (${notaId}, ${s}, ${m}, ${p}, ${nota}, 100.00, NULL);`);
      notasById[`${s}:${m}:${p}`] = { id: notaId, valor: nota };
    }
  }
});
notasInsert.forEach((r) => lineas.push(r));

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- ASISTENCIAS (julio 2026, materia base del grado del estudiante)');
lineas.push('-- ---------------------------------------------------------------');
estudiantes.forEach((_, i) => {
  const s = i + 1;
  const gradoId = gradoPorEstudiante[i];
  const materiaId = materiaDeGrado(gradoId, 0);
  fechasJulio.forEach((fecha, idx) => {
    const estado = estadoAsistencia(s, idx);
    lineas.push(`INSERT INTO asistencias (estudiante_id, materia_id, fecha, estado, observaciones) VALUES (${s}, ${materiaId}, '${fecha}', '${estado}', NULL);`);
  });
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- PAGOS (matrícula 2026 + pensiones feb-jul)');
lineas.push('-- ---------------------------------------------------------------');
let pagoId = 0;
const pagosInfo = [];
estudiantes.forEach((_, i) => {
  const s = i + 1;
  pagoId += 1;
  pagosInfo.push({ id: pagoId, estudiante_id: s, concepto_id: 1, periodo_referencia: 'Matrícula 2026', monto: 820000, emision: '2026-01-15', vencimiento: '2026-02-15', fecha_pago: '2026-01-20', metodo: 'Efectivo' });
  MESES.forEach((mes, m) => {
    const cfg = configPension(s, m);
    pagoId += 1;
    pagosInfo.push({
      id: pagoId, estudiante_id: s, concepto_id: 2, periodo_referencia: `${mes} 2026`, monto: 350000,
      emision: cfg.emision, vencimiento: cfg.vencimiento, fecha_pago: cfg.fecha_pago, metodo: cfg.metodo,
    });
  });
});
pagosInfo.forEach((p) => {
  const estado = estadoPago({ fecha_pago: p.fecha_pago, fecha_vencimiento: p.vencimiento });
  const fechaPago = p.fecha_pago ? `'${p.fecha_pago}'` : 'NULL';
  const metodo = p.metodo ? `'${p.metodo}'` : 'NULL';
  lineas.push(`INSERT INTO pagos (id, estudiante_id, concepto_id, periodo_referencia, monto, fecha_emision, fecha_vencimiento, fecha_pago, estado, metodo_pago) VALUES (${p.id}, ${p.estudiante_id}, ${p.concepto_id}, ${q(p.periodo_referencia)}, ${p.monto}, '${p.emision}', '${p.vencimiento}', ${fechaPago}, '${estado}', ${metodo});`);
});

lineas.push('');
lineas.push('-- ---------------------------------------------------------------');
lineas.push('-- NOTIFICACIONES DE EJEMPLO (para que el campanario muestre contenido)');
lineas.push('-- ---------------------------------------------------------------');
// Bienvenida general a todos los usuarios
[1, 2, 3, 4, 5].forEach((u) => {
  lineas.push(`INSERT INTO notificaciones (tipo_id, usuario_id, titulo, mensaje, referencia_tabla, referencia_id, leida) VALUES (6, ${u}, 'Bienvenido al ERP', 'Tu cuenta quedó habilitada para el año lectivo 2026.', NULL, NULL, ${u === 1 ? 0 : 1});`);
});
// NOTA_BAJA del tutor demo (usuario 5, tutor_id=1): primer periodo 1 con nota <3.0
// de un estudiante a cargo del tutor 1 (estudiantes 1, 11, 12, 22).
const hijosDelTutor = [1, 11, 12, 22];
let notaBaja = null;
for (const s of hijosDelTutor) {
  for (let m = 1; m <= 7; m += 1) {
    const key = `${s}:${m}:1`;
    if (notasById[key] && Number(notasById[key].valor) < 3.0) {
      notaBaja = { ...notasById[key], s, m };
      break;
    }
  }
  if (notaBaja) break;
}
if (notaBaja) {
  const nombreEst = `${estudiantes[notaBaja.s - 1][0]} ${estudiantes[notaBaja.s - 1][1]}`;
  lineas.push(`INSERT INTO notificaciones (tipo_id, usuario_id, titulo, mensaje, referencia_tabla, referencia_id, leida) VALUES (3, 5, 'Nota baja registrada', '${nombreEst} obtuvo una nota de ${notaBaja.valor} en ${materias[notaBaja.m - 1][0]} (Periodo 1).', 'notas', ${notaBaja.id}, 0);`);
}
// PAGO_VENCIDO del primer pago vencido de pension -> secretaria (usuario 2)
const primerVencido = pagosInfo.find((p) => estadoPago({ fecha_pago: p.fecha_pago, fecha_vencimiento: p.vencimiento }) === 'Vencido' && p.concepto_id === 2);
lineas.push(`INSERT INTO notificaciones (tipo_id, usuario_id, titulo, mensaje, referencia_tabla, referencia_id, leida) VALUES (1, 2, 'Pago vencido', 'El cobro ${primerVencido.id} (${primerVencido.periodo_referencia}) está vencido.', 'pagos', ${primerVencido.id}, 0);`);
// MATRICULA pendiente (estudiante 5) y retirada (estudiante 20) -> secretaria
lineas.push(`INSERT INTO notificaciones (tipo_id, usuario_id, titulo, mensaje, referencia_tabla, referencia_id, leida) VALUES (5, 2, 'Matrícula pendiente', 'Isabella García tiene una matrícula en estado Pendiente.', 'matriculas', 5, 0);`);
lineas.push(`INSERT INTO notificaciones (tipo_id, usuario_id, titulo, mensaje, referencia_tabla, referencia_id, leida) VALUES (5, 2, 'Matrícula retirada', 'Tomás Londoño registró retiro de la institución.', 'matriculas', 20, 0);`);
// INASISTENCIA: estudiante 12 con 4 ausencias en julio -> secretaria
lineas.push(`INSERT INTO notificaciones (tipo_id, usuario_id, titulo, mensaje, referencia_tabla, referencia_id, leida) VALUES (4, 2, 'Inasistencias sin justificar', 'Julián Pardo acumula 4 ausencias sin justificar en este mes.', 'estudiantes', 12, 0);`);

lineas.push('');
lineas.push('-- FIN SEED');
lineas.push('');

const bloque = lineas.join('\n');
const force = process.argv.includes('--force');

const actual = fs.readFileSync(SQL_FILE, 'utf8');
const idxMarcador = actual.indexOf(MARKER);
if (idxMarcador !== -1 && !force) {
  console.log('El marcador SEED ya existe en cues-colegio-final.sql. No se duplicó.');
  console.log('Para regenerar: node scripts/generar-seed.js --force');
} else {
  const base = idxMarcador === -1 ? actual : actual.slice(0, idxMarcador);
  const separador = base.endsWith('\n') ? '' : '\n';
  fs.writeFileSync(SQL_FILE, base + separador + bloque);
  console.log(force ? 'Seed regenerado en cues-colegio-final.sql' : 'Seed agregado al final de cues-colegio-final.sql');
}
console.log(`Filas generadas: horarios=${horarioRows.length}, notas=${notaId}, pagos=${pagoId}`);
