const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');

/**
 * Splits a MySQL script containing DELIMITER directives into executable statements.
 */
function parseSqlStatements(sqlText) {
  const lines = sqlText.replace(/\r\n/g, '\n').split('\n');
  let delimiter = ';';
  let buffer = '';
  const statements = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('--')) {
      continue;
    }

    const delimMatch = trimmed.match(/^DELIMITER\s+(.+)$/i);
    if (delimMatch) {
      if (buffer.trim()) {
        statements.push(buffer.trim());
        buffer = '';
      }
      delimiter = delimMatch[1].trim();
      continue;
    }

    buffer += (buffer ? '\n' : '') + rawLine;
    if (buffer.trimEnd().endsWith(delimiter)) {
      const idx = buffer.lastIndexOf(delimiter);
      const stmt = buffer.slice(0, idx).trim();
      if (stmt) statements.push(stmt);
      buffer = '';
    }
  }

  if (buffer.trim()) {
    statements.push(buffer.trim());
  }
  return statements;
}

async function runSqlFile(conn, filePath) {
  const fileName = path.basename(filePath);
  console.log(`[SQL] Executing ${fileName}...`);
  const content = fs.readFileSync(filePath, 'utf8');
  const statements = parseSqlStatements(content);
  for (const stmt of statements) {
    await conn.query(stmt);
  }
  console.log(`[SQL] Completed ${fileName} (${statements.length} statements)`);
}

async function main() {
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: false,
  });

  try {
    const dbDir = path.resolve(__dirname, '../../database');
    await runSqlFile(conn, path.join(dbDir, '01_schema.sql'));
    await runSqlFile(conn, path.join(dbDir, '02_seed.sql'));
    await runSqlFile(conn, path.join(dbDir, '03_views_and_queries.sql'));
    await runSqlFile(conn, path.join(dbDir, '04_procedures_triggers.sql'));
    await runSqlFile(conn, path.join(dbDir, '05_rbac_and_optimization.sql'));

    // Ensure seeded passwords use fresh valid bcrypt hash for Password@123
    const freshHash = await bcrypt.hash('Password@123', 10);
    await conn.query('UPDATE payroll_attendance_db.users SET password_hash = ?', [freshHash]);
    console.log('[Auth] Updated all seeded user accounts with bcrypt hash for Password@123');

    const [[counts]] = await conn.query(
      `SELECT
         (SELECT COUNT(*) FROM payroll_attendance_db.departments) AS departments,
         (SELECT COUNT(*) FROM payroll_attendance_db.designations) AS designations,
         (SELECT COUNT(*) FROM payroll_attendance_db.employees) AS employees,
         (SELECT COUNT(*) FROM payroll_attendance_db.users) AS users,
         (SELECT COUNT(*) FROM payroll_attendance_db.attendance) AS attendance,
         (SELECT COUNT(*) FROM payroll_attendance_db.leaves) AS leaves,
         (SELECT COUNT(*) FROM payroll_attendance_db.payroll) AS payroll`
    );
    console.log('[DB Ready]', counts);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('[DB Setup Failed]', err);
  process.exit(1);
});
