/*
 * Restaura la base de datos al dataset demo pristino.
 * Uso:  node scripts/restore-db.js
 * Ejecuta cues-colegio-final.sql (schema 3FN + catálogos + seed demo)
 * contra la BD configurada en backend/.env.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2');

const sqlPath = path.resolve(__dirname, '../../cues-colegio-final.sql');
const sql = fs.readFileSync(sqlPath, 'utf8');

const conn = mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  multipleStatements: true,
  charset: 'utf8mb4',
});

conn.query(sql, (err) => {
  if (err) {
    console.error('ERROR:', err.message);
    process.exit(1);
  }
  console.log(`Dataset restaurado desde ${path.basename(sqlPath)}`);
  conn.end(() => process.exit(0));
});
