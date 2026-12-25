const { query } = require('../config/db');

async function recordAudit({ userId = null, action, entityType, entityId = null, oldValues = null, newValues = null, ipAddress = null }) {
  try {
    await query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        action,
        entityType,
        entityId ? String(entityId) : null,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        ipAddress,
      ]
    );
  } catch (err) {
    console.error('[AuditLog Warning]', err.message);
  }
}

module.exports = { recordAudit };
