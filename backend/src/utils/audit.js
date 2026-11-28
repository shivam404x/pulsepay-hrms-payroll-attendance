const { pool } = require('../config/db');

async function recordAudit(executor, { userId = null, action, tableName, recordId, oldValues = null, newValues = null, ipAddress = null }) {
  const db = executor || pool;
  await db.query(
    `INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      action,
      tableName,
      String(recordId),
      oldValues ? JSON.stringify(oldValues) : null,
      newValues ? JSON.stringify(newValues) : null,
      ipAddress,
    ]
  );
}

module.exports = { recordAudit };
