const bcrypt = require("bcryptjs");
const pool = require("../config/db");
const { issueToken } = require("../middleware/auth");
const { decryptText, encryptText, hashEmail, maskEmail, normalizeEmail } = require("../utils/piiCrypto");
const { ensureAdminUser } = require("../utils/securityBootstrap");

const LOGIN_FAILURE_MESSAGE = "Invalid email or password.";
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const VALID_ROLES = new Set(["Employee", "Manager", "HR"]);

function serializeUser(row) {
  const fullName = row.full_name || [row.first_name, row.last_name].filter(Boolean).join(" ");
  return {
    id: row.id,
    fullName,
    role: row.role,
    employeeId: row.employee_id,
    accountStatus: row.account_status,
    emailMasked: maskEmail(decryptText(row.email)),
    firstName: row.first_name,
    lastName: row.last_name,
    department: row.department,
    phone: row.phone,
  };
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validatePasswordStrength(password) {
  return (
    password.length >= 12 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

function getClientIp(req) {
  return String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
}

async function writeLoginAudit(req, { userId = null, identifier, success, failureReason = null }) {
  await pool.query(
    `INSERT INTO login_audit_logs (user_id, identifier, ip_address, browser, success, failure_reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, identifier, getClientIp(req), req.headers["user-agent"] || "", success, failureReason]
  );
}

exports.login = async (req, res) => {
  const identifier = String(req.body?.identifier || req.body?.email || "").trim();
  const password = String(req.body?.password || "");

  if (!identifier || !password) {
    return res.status(400).json({ error: "Email or employee ID and password are required" });
  }

  if (identifier.includes("@") && !isEmail(identifier)) {
    return res.status(400).json({ error: "Enter a valid email address" });
  }

  try {
    const normalizedEmail = identifier.includes("@") ? normalizeEmail(identifier) : "";
    const result = normalizedEmail
      ? await pool.query(
          `SELECT id, employee_id, first_name, last_name, full_name, email, password_hash, role,
                  is_active, account_status, failed_login_attempts, locked_until
           FROM users
           WHERE email_hash = $1
           LIMIT 1`,
          [hashEmail(normalizedEmail)]
        )
      : await pool.query(
          `SELECT id, employee_id, first_name, last_name, full_name, email, password_hash, role,
                  is_active, account_status, failed_login_attempts, locked_until
           FROM users
           WHERE LOWER(employee_id) = LOWER($1)
           LIMIT 1`,
          [identifier]
        );

    const user = result.rows[0];
    if (!user) {
      await writeLoginAudit(req, { identifier, success: false, failureReason: "unknown_identifier" });
      return res.status(401).json({ error: LOGIN_FAILURE_MESSAGE });
    }

    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      await writeLoginAudit(req, { userId: user.id, identifier, success: false, failureReason: "account_locked" });
      return res.status(423).json({ error: "Account is temporarily locked. Try again later." });
    }

    if (!user.is_active || (user.account_status || "Active") !== "Active") {
      await writeLoginAudit(req, { userId: user.id, identifier, success: false, failureReason: "inactive_account" });
      return res.status(403).json({ error: "Account is not active. Contact an administrator." });
    }

    const matches = await bcrypt.compare(password, user.password_hash || "");
    if (!matches) {
      const attempts = Number(user.failed_login_attempts || 0) + 1;
      const lockedUntil = attempts >= MAX_FAILED_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null;
      await pool.query(
        `UPDATE users
         SET failed_login_attempts = $1, locked_until = $2
         WHERE id = $3`,
        [attempts, lockedUntil, user.id]
      );
      await writeLoginAudit(req, { userId: user.id, identifier, success: false, failureReason: "invalid_credentials" });
      return res.status(401).json({ error: LOGIN_FAILURE_MESSAGE });
    }

    await pool.query(
      `UPDATE users
       SET failed_login_attempts = 0, locked_until = NULL, last_login = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [user.id]
    );
    await writeLoginAudit(req, { userId: user.id, identifier, success: true });

    res.json({
      token: issueToken(user),
      user: serializeUser(user),
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    res.status(500).json({ error: "Failed to authenticate user" });
  }
};

exports.register = async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || "");
  const confirmPassword = String(req.body?.confirmPassword || "");
  const firstName = String(req.body?.firstName || "").trim();
  const lastName = String(req.body?.lastName || "").trim();
  const employeeId = String(req.body?.employeeId || "").trim();
  const department = String(req.body?.department || "").trim();
  const role = VALID_ROLES.has(req.body?.role) ? req.body.role : "Employee";
  const phone = String(req.body?.phone || "").trim();
  const designation = String(req.body?.designation || "").trim();
  const acceptedPolicies = Boolean(req.body?.acceptedPolicies);

  if (!firstName || !lastName || !employeeId || !department || !email || !password || !confirmPassword || !phone || !designation) {
    return res.status(400).json({ error: "Complete all required registration fields" });
  }

  if (!isEmail(email)) {
    return res.status(400).json({ error: "Enter a valid company email address" });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ error: "Passwords do not match" });
  }

  if (!validatePasswordStrength(password)) {
    return res.status(400).json({ error: "Password does not meet the security requirements" });
  }

  if (!acceptedPolicies) {
    return res.status(400).json({ error: "Accept office policies to continue" });
  }

  try {
    const existing = await pool.query(
      `SELECT id
       FROM users
       WHERE email_hash = $1 OR LOWER(employee_id) = LOWER($2)
       LIMIT 1`,
      [hashEmail(email), employeeId]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "An account with this email or employee ID already exists" });
    }

    const fullName = `${firstName} ${lastName}`;
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (
         employee_id, first_name, last_name, full_name, email, email_hash, password_hash,
         department, role, phone, is_active, account_status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, FALSE, 'Pending Approval')
       RETURNING id, employee_id, first_name, last_name, full_name, email, role, account_status`,
      [employeeId, firstName, lastName, fullName, encryptText(email), hashEmail(email), passwordHash, department, role, phone]
    );

    const user = result.rows[0];

    if (designation) {
      await pool.query(
        `INSERT INTO employees (employee_code, full_name, designation, department)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT DO NOTHING`,
        [employeeId, fullName, designation, department]
      );
    }

    res.status(201).json({
      message: "Registration submitted. An admin must activate the account before login.",
      user: serializeUser(user),
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);
    res.status(500).json({ error: "Failed to register user" });
  }
};

exports.bootstrap = async (req, res) => {
  if (process.env.ENABLE_AUTH_BOOTSTRAP !== "true") {
    return res.status(404).json({ error: "Not found" });
  }

  try {
    await ensureAdminUser();
    res.json({ message: "Admin bootstrap completed" });
  } catch (error) {
    console.error("BOOTSTRAP ERROR:", error);
    res.status(500).json({ error: "Failed to bootstrap admin user" });
  }
};

exports.me = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, employee_id, first_name, last_name, full_name, email, role, account_status, department, phone
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [req.user.sub]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(serializeUser(result.rows[0]));
  } catch (error) {
    console.error("ME ERROR:", error);
    res.status(500).json({ error: "Failed to load current user" });
  }
};

exports.profile = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, employee_id, first_name, last_name, full_name, email, role, account_status, department, phone
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [req.user.sub]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "User not found" });
    }

    const pending = await pool.query(
      `SELECT id, requested_values AS "requestedValues", status, admin_comment AS "adminComment", created_at AS "createdAt"
       FROM profile_change_requests
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 5`,
      [req.user.sub]
    );

    res.json({ user: serializeUser(result.rows[0]), requests: pending.rows });
  } catch (error) {
    console.error("PROFILE ERROR:", error);
    res.status(500).json({ error: "Failed to load profile" });
  }
};

exports.requestProfileChange = async (req, res) => {
  const allowed = ["firstName", "lastName", "department", "phone"];
  const requestedValues = {};

  for (const key of allowed) {
    if (req.body?.[key] !== undefined) {
      requestedValues[key] = String(req.body[key]).trim();
    }
  }

  if (Object.keys(requestedValues).length === 0) {
    return res.status(400).json({ error: "No profile changes submitted" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO profile_change_requests (user_id, requested_values)
       VALUES ($1, $2)
       RETURNING id, requested_values AS "requestedValues", status, created_at AS "createdAt"`,
      [req.user.sub, requestedValues]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("PROFILE CHANGE REQUEST ERROR:", error);
    res.status(500).json({ error: "Failed to submit profile change request" });
  }
};

exports.forgotPassword = async (req, res) => {
  const identifier = String(req.body?.identifier || req.body?.email || "").trim();
  if (!identifier) {
    return res.status(400).json({ error: "Email or employee ID is required" });
  }

  res.json({
    message: "If an account exists, password reset instructions will be sent.",
    nextStep: "verification_code",
  });
};
