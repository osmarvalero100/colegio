const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_LIMIT || 8),
  queueLimit: 0,
  charset: 'utf8mb4',
  dateStrings: true,
  decimalNumbers: true,
  ssl: process.env.DB_SSL === 'true'
    ? { rejectUnauthorized: false }
    : undefined,
});

pool.on('connection', (conn) => {
  conn.on('error', (err) => {
    if (err.code === 'PROTOCOL_CONNECTION_LOST') {
      console.error('[db] Conexión perdida, el pool reintentará reconectar.');
    }
  });
});

async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

async function getConnection() {
  return pool.getConnection();
}

async function ping() {
  const conn = await getConnection();
  try {
    await conn.ping();
  } finally {
    conn.release();
  }
}

async function run(conn, sql, params = []) {
  const [rows] = conn ? await conn.query(sql, params) : await pool.query(sql, params);
  return rows;
}

module.exports = { pool, query, getConnection, ping, run };
