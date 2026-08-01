require('dotenv').config();

const app = require('./app');
const { ping } = require('./config/db');
const { iniciarJob } = require('./jobs/generarNotificaciones.job');

const PORT = process.env.PORT || 3000;

async function arrancar() {
  try {
    await ping();
    console.log('[db] Conexión a MySQL establecida');
  } catch (err) {
    console.error('[db] No se pudo conectar a MySQL:', err.message);
    console.error('[db] La app arrancará igual; reintente cuando la base esté disponible.');
  }

  app.listen(PORT, () => {
    console.log(`[server] API escuchando en http://localhost:${PORT}`);
    console.log(`[server] Documentación en http://localhost:${PORT}/api-docs`);
  });

  iniciarJob();
}

arrancar();

process.on('unhandledRejection', (reason) => {
  console.error('[server] Promesa sin manejar:', reason);
});
