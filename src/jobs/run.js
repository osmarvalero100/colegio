require('dotenv').config();
const { ejecutarTareasDiarias } = require('./generarNotificaciones.job');

ejecutarTareasDiarias()
  .then((resumen) => {
    console.log('Notificaciones generadas:', resumen);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
