const pool = require("../config/db");

function getClientIp(req) {
  return String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
}

async function writeAuditLog(req, { action, entityType, entityId = null, oldValues = {}, newValues = {} }) {
  await pool.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      req.user?.sub || null,
      action,
      entityType,
      entityId,
      oldValues,
      newValues,
      getClientIp(req),
      req.headers["user-agent"] || "",
    ]
  );
}

module.exports = { writeAuditLog };
