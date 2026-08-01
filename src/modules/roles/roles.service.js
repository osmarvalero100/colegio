const { query } = require('../../config/db');

async function listar() {
  return query('SELECT id, codigo, nombre, descripcion FROM roles ORDER BY id');
}

module.exports = { listar };
