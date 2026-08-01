const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const { swaggerSpec } = require('./config/swagger');
const { errorHandler } = require('./middlewares/errorHandler');
const { pool } = require('./config/db');

const app = express();

const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : '*';
app.use(cors({ origin: corsOrigins }));

app.use(express.json({ limit: '2mb' }));

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: 'ERP Colegio San Rafael — API Docs' }));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));

app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/estudiantes', require('./modules/estudiantes/estudiantes.routes'));
app.use('/api/tutores', require('./modules/tutores/tutores.routes'));
app.use('/api/profesores', require('./modules/profesores/profesores.routes'));
app.use('/api/especialidades', require('./modules/especialidades/especialidades.routes'));
app.use('/api/materias', require('./modules/materias/materias.routes'));
app.use('/api/grados', require('./modules/grados/grados.routes'));
app.use('/api/anios-lectivos', require('./modules/aniosLectivos/aniosLectivos.routes'));
app.use('/api/periodos-academicos', require('./modules/periodosAcademicos/periodosAcademicos.routes'));
app.use('/api/conceptos-pago', require('./modules/conceptosPago/conceptosPago.routes'));
app.use('/api/matriculas', require('./modules/matriculas/matriculas.routes'));
app.use('/api/horarios', require('./modules/horarios/horarios.routes'));
app.use('/api/notas', require('./modules/notas/notas.routes'));
app.use('/api/asistencias', require('./modules/asistencias/asistencias.routes'));
app.use('/api/pagos', require('./modules/pagos/pagos.routes'));
app.use('/api/usuarios', require('./modules/usuarios/usuarios.routes'));
app.use('/api/roles', require('./modules/roles/roles.routes'));
app.use('/api/notificaciones', require('./modules/notificaciones/notificaciones.routes'));

app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: `Ruta no encontrada: ${req.method} ${req.originalUrl}` } });
});

app.use(errorHandler);

pool.on('error', (err) => {
  console.error('[db] Error del pool:', err.message);
});

module.exports = app;
