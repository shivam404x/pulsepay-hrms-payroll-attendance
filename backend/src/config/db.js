const mysql = require('mysql2/promise');
const env = require('./env');

const sslConfig =
  process.env.DB_SSL === 'true'
    ? { ssl: { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED === 'true' } }
    : {};

const basePoolConfig = {
  host: env.db.host,
  port: env.db.port,
  database: env.db.database,
  waitForConnections: true,
  queueLimit: 0,
  decimalNumbers: true,
  dateStrings: true,
  ...sslConfig,
};

const pool = mysql.createPool({
  ...basePoolConfig,
  user: env.db.user,
  password: env.db.password,
  connectionLimit: 15,
});

const isLocalHost = ['127.0.0.1', 'localhost'].includes(env.db.host);
const useRolePools =
  process.env.DB_USE_ROLE_POOLS === 'true' ||
  (process.env.DB_USE_ROLE_POOLS !== 'false' && (isLocalHost || Boolean(process.env.DB_USER_HR)));

const ROLE_DB_USERS = {
  ADMIN: process.env.DB_USER_ADMIN || 'pulsepay_admin',
  HR_MANAGER: process.env.DB_USER_HR || 'pulsepay_hr',
  FINANCE_MANAGER: process.env.DB_USER_FINANCE || 'pulsepay_finance',
  EMPLOYEE: process.env.DB_USER_EMPLOYEE || 'pulsepay_emp',
};

const roleDbPassword = process.env.DB_ROLE_PASSWORD || 'PulsePayRole#2026';

const rolePools = useRolePools
  ? Object.fromEntries(
      Object.entries(ROLE_DB_USERS).map(([role, user]) => [
        role,
        mysql.createPool({
          ...basePoolConfig,
          user,
          password: roleDbPassword,
          connectionLimit: 8,
        }),
      ])
    )
  : {};

function getPoolForRole(role) {
  return rolePools[role] || pool;
}

/**
 * Execute an async callback inside an ACID MySQL transaction.
 */
async function withTransaction(callback, targetPool = pool) {
  const conn = await targetPool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function testConnection() {
  const conn = await pool.getConnection();
  try {
    await conn.query('SELECT 1');
    return true;
  } finally {
    conn.release();
  }
}

module.exports = {
  pool,
  getPoolForRole,
  withTransaction,
  testConnection,
};
