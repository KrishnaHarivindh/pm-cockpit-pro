const bcrypt = require("bcryptjs");
const pool = require("../config/db");
const { decryptText, maskEmail } = require("../utils/piiCrypto");
const { writeAuditLog } = require("../utils/auditLogger");

const ROLES = new Set(["Employee", "Manager", "HR", "Admin"]);
const STATUSES = new Set(["Pending Approval", "Active", "Suspended", "Disabled"]);

function serializeUser(row) {
  return {
    id: row.id,
    fullName: row.full_name || [row.first_name, row.last_name].filter(Boolean).join(" "),
    firstName: row.first_name,
    lastName: row.last_name,
    emailMasked: row.email ? maskEmail(decryptText(row.email)) : "",
    employeeId: row.employee_id,
    department: row.department,
    phone: row.phone,
    role: row.role,
    accountStatus: row.account_status,
    isActive: row.is_active,
    failedLoginAttempts: row.failed_login_attempts || 0,
    lockedUntil: row.locked_until,
    lastLogin: row.last_login,
    passwordChangedAt: row.password_changed_at,
    mustChangePassword: row.must_change_password,
    createdAt: row.created_at,
  };
}

async function getUserById(id) {
  const result = await pool.query(
    `SELECT id, first_name, last_name, full_name, email, employee_id, department, phone, role,
            account_status, is_active, failed_login_attempts, locked_until, last_login,
            password_changed_at, must_change_password, created_at
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [id]
  );
  return result.rows[0] || null;
}

exports.listUsers = async (req, res) => {
  const page = Math.max(Number(req.query.page || 1), 1);
  const pageSize = Math.min(Math.max(Number(req.query.pageSize || 25), 1), 100);
  const offset = (page - 1) * pageSize;
  const search = String(req.query.search || "").trim();
  const role = String(req.query.role || "").trim();
  const status = String(req.query.status || "").trim();
  const department = String(req.query.department || "").trim();

  const filters = [];
  const values = [];

  if (search) {
    values.push(`%${search.toLowerCase()}%`);
    filters.push(`(
      LOWER(COALESCE(full_name, '')) LIKE $${values.length}
      OR LOWER(COALESCE(employee_id, '')) LIKE $${values.length}
      OR LOWER(COALESCE(department, '')) LIKE $${values.length}
    )`);
  }

  if (ROLES.has(role)) {
    values.push(role);
    filters.push(`role = $${values.length}`);
  }

  if (STATUSES.has(status)) {
    values.push(status);
    filters.push(`account_status = $${values.length}`);
  }

  if (department) {
    values.push(department);
    filters.push(`department = $${values.length}`);
  }

  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";

  try {
    const result = await pool.query(
      `SELECT id, first_name, last_name, full_name, email, employee_id, department, phone, role,
              account_status, is_active, failed_login_attempts, locked_until, last_login,
              password_changed_at, must_change_password, created_at,
              COUNT(*) OVER() AS total_count
       FROM users
       ${where}
       ORDER BY created_at DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, pageSize, offset]
    );

    res.json({
      users: result.rows.map(serializeUser),
      total: Number(result.rows[0]?.total_count || 0),
      page,
      pageSize,
    });
  } catch (error) {
    console.error("USER LIST ERROR:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
};

exports.getUser = async (req, res) => {
  try {
    const user = await getUserById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const logins = await pool.query(
      `SELECT id, login_time AS "loginTime", ip_address AS "ipAddress", browser, success, failure_reason AS "failureReason"
       FROM login_audit_logs
       WHERE user_id = $1
       ORDER BY login_time DESC
       LIMIT 10`,
      [req.params.id]
    );

    const actions = await pool.query(
      `SELECT id, action, entity_type AS "entityType", entity_id AS "entityId", created_at AS "createdAt"
       FROM audit_logs
       WHERE user_id = $1 OR entity_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [req.params.id]
    );

    res.json({ user: serializeUser(user), recentLogins: logins.rows, recentActions: actions.rows });
  } catch (error) {
    console.error("USER DETAIL ERROR:", error);
    res.status(500).json({ error: "Failed to fetch user details" });
  }
};

exports.updateUser = async (req, res) => {
  const { role, accountStatus, department, phone } = req.body || {};

  if (role !== undefined && !ROLES.has(role)) {
    return res.status(400).json({ error: "Invalid role" });
  }

  if (accountStatus !== undefined && !STATUSES.has(accountStatus)) {
    return res.status(400).json({ error: "Invalid account status" });
  }

  try {
    const existing = await getUserById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "User not found" });
    }

    if (req.params.id === req.user.sub && existing.role === "Admin" && role && role !== "Admin") {
      return res.status(400).json({ error: "You cannot remove your own Admin role" });
    }

    const nextRole = role ?? existing.role;
    const nextStatus = accountStatus ?? existing.account_status;
    const isActive = !["Suspended", "Disabled"].includes(nextStatus);

    const result = await pool.query(
      `UPDATE users
       SET role = $1,
           account_status = $2,
           is_active = $3,
           department = COALESCE($4, department),
           phone = COALESCE($5, phone),
           updated_by = $6
       WHERE id = $7
       RETURNING id, first_name, last_name, full_name, email, employee_id, department, phone, role,
                 account_status, is_active, failed_login_attempts, locked_until, last_login,
                 password_changed_at, must_change_password, created_at`,
      [nextRole, nextStatus, isActive, department ?? null, phone ?? null, req.user.sub, req.params.id]
    );

    await writeAuditLog(req, {
      action: "USER_UPDATED",
      entityType: "users",
      entityId: req.params.id,
      oldValues: { role: existing.role, accountStatus: existing.account_status, department: existing.department, phone: existing.phone },
      newValues: { role: nextRole, accountStatus: nextStatus, department: department ?? existing.department, phone: phone ?? existing.phone },
    });

    res.json(serializeUser(result.rows[0]));
  } catch (error) {
    console.error("USER UPDATE ERROR:", error);
    res.status(500).json({ error: "Failed to update user" });
  }
};

async function setStatus(req, res, status, action) {
  try {
    const existing = await getUserById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "User not found" });
    }

    if (req.params.id === req.user.sub && status !== "Active") {
      return res.status(400).json({ error: "You cannot change your own account to this status" });
    }

    const isActive = !["Suspended", "Disabled"].includes(status);
    const result = await pool.query(
      `UPDATE users
       SET account_status = $1, is_active = $2, locked_until = NULL, failed_login_attempts = 0, updated_by = $3
       WHERE id = $4
       RETURNING id, first_name, last_name, full_name, email, employee_id, department, phone, role,
                 account_status, is_active, failed_login_attempts, locked_until, last_login,
                 password_changed_at, must_change_password, created_at`,
      [status, isActive, req.user.sub, req.params.id]
    );

    await writeAuditLog(req, {
      action,
      entityType: "users",
      entityId: req.params.id,
      oldValues: { accountStatus: existing.account_status, isActive: existing.is_active },
      newValues: { accountStatus: status, isActive },
    });

    res.json(serializeUser(result.rows[0]));
  } catch (error) {
    console.error(`${action} ERROR:`, error);
    res.status(500).json({ error: "Failed to update user status" });
  }
}

exports.activateUser = (req, res) => setStatus(req, res, "Active", "USER_ACTIVATED");
exports.suspendUser = (req, res) => setStatus(req, res, "Suspended", "USER_SUSPENDED");
exports.disableUser = (req, res) => setStatus(req, res, "Disabled", "USER_DISABLED");

exports.resetPassword = async (req, res) => {
  const temporaryPassword = String(req.body?.temporaryPassword || "");
  if (temporaryPassword.length < 12) {
    return res.status(400).json({ error: "Temporary password must be at least 12 characters" });
  }

  try {
    const existing = await getUserById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "User not found" });
    }

    const passwordHash = await bcrypt.hash(temporaryPassword, 10);
    await pool.query(
      `UPDATE users
       SET password_hash = $1,
           password_changed_at = CURRENT_TIMESTAMP,
           must_change_password = TRUE,
           failed_login_attempts = 0,
           locked_until = NULL,
           updated_by = $2
       WHERE id = $3`,
      [passwordHash, req.user.sub, req.params.id]
    );

    await writeAuditLog(req, {
      action: "PASSWORD_RESET_REQUESTED",
      entityType: "users",
      entityId: req.params.id,
      oldValues: {},
      newValues: { mustChangePassword: true },
    });

    res.json({ message: "Temporary password set. User must change it on next login." });
  } catch (error) {
    console.error("PASSWORD RESET ERROR:", error);
    res.status(500).json({ error: "Failed to reset password" });
  }
};

exports.listProfileChangeRequests = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         p.id,
         p.user_id AS "userId",
         p.requested_values AS "requestedValues",
         p.status,
         p.admin_comment AS "adminComment",
         p.created_at AS "createdAt",
         u.full_name AS "fullName",
         u.employee_id AS "employeeId",
         u.department,
         u.phone
       FROM profile_change_requests p
       INNER JOIN users u ON u.id = p.user_id
       WHERE p.status = 'Pending'
       ORDER BY p.created_at DESC
       LIMIT 50`
    );

    res.json({ requests: result.rows });
  } catch (error) {
    console.error("PROFILE REQUEST LIST ERROR:", error);
    res.status(500).json({ error: "Failed to fetch profile change requests" });
  }
};

exports.approveProfileChangeRequest = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const request = await client.query(
      `SELECT id, user_id, requested_values, status
       FROM profile_change_requests
       WHERE id = $1
       FOR UPDATE`,
      [req.params.id]
    );

    if (!request.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Profile change request not found" });
    }

    if (request.rows[0].status !== "Pending") {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Profile change request is already reviewed" });
    }

    const values = request.rows[0].requested_values || {};
    const firstName = values.firstName;
    const lastName = values.lastName;
    const department = values.department;
    const phone = values.phone;

    const existing = await client.query(
      `SELECT first_name, last_name, full_name, department, phone
       FROM users
       WHERE id = $1`,
      [request.rows[0].user_id]
    );

    const nextFirstName = firstName || existing.rows[0].first_name || "";
    const nextLastName = lastName || existing.rows[0].last_name || "";
    const nextFullName = [nextFirstName, nextLastName].filter(Boolean).join(" ") || existing.rows[0].full_name;

    await client.query(
      `UPDATE users
       SET first_name = COALESCE($1, first_name),
           last_name = COALESCE($2, last_name),
           full_name = $3,
           department = COALESCE($4, department),
           phone = COALESCE($5, phone),
           updated_by = $6
       WHERE id = $7`,
      [firstName || null, lastName || null, nextFullName, department || null, phone || null, req.user.sub, request.rows[0].user_id]
    );

    await client.query(
      `UPDATE profile_change_requests
       SET status = 'Approved', reviewed_by = $1, reviewed_at = CURRENT_TIMESTAMP, admin_comment = $2
       WHERE id = $3`,
      [req.user.sub, req.body?.adminComment || "", req.params.id]
    );

    await writeAuditLog(req, {
      action: "PROFILE_CHANGE_APPROVED",
      entityType: "profile_change_requests",
      entityId: req.params.id,
      oldValues: {},
      newValues: values,
    });

    await client.query("COMMIT");
    res.json({ message: "Profile change approved" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("PROFILE REQUEST APPROVE ERROR:", error);
    res.status(500).json({ error: "Failed to approve profile change request" });
  } finally {
    client.release();
  }
};

exports.rejectProfileChangeRequest = async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE profile_change_requests
       SET status = 'Rejected', reviewed_by = $1, reviewed_at = CURRENT_TIMESTAMP, admin_comment = $2
       WHERE id = $3 AND status = 'Pending'
       RETURNING id, requested_values`,
      [req.user.sub, req.body?.adminComment || "", req.params.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "Pending profile change request not found" });
    }

    await writeAuditLog(req, {
      action: "PROFILE_CHANGE_REJECTED",
      entityType: "profile_change_requests",
      entityId: req.params.id,
      oldValues: result.rows[0].requested_values || {},
      newValues: {},
    });

    res.json({ message: "Profile change rejected" });
  } catch (error) {
    console.error("PROFILE REQUEST REJECT ERROR:", error);
    res.status(500).json({ error: "Failed to reject profile change request" });
  }
};
