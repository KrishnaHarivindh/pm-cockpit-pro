const bcrypt = require("bcryptjs");
const pool = require("../config/db");
const {
  encryptText,
  hashEmail,
  isEncrypted,
} = require("./piiCrypto");

async function ensureAdminUser() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const fullName = process.env.ADMIN_NAME || "Project Lelouch Admin";

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be configured before bootstrapping an admin user.");
  }
  const [firstName, ...lastNameParts] = fullName.split(" ");
  const lastName = lastNameParts.join(" ") || "Admin";
  const emailHash = hashEmail(email);

  const existing = await pool.query("SELECT id FROM users WHERE email_hash = $1 LIMIT 1", [emailHash]);
  if (existing.rows.length > 0) {
    await pool.query(
      `UPDATE users
       SET role = 'Admin',
           is_active = TRUE,
           account_status = 'Active',
           employee_id = COALESCE(employee_id, 'ADMIN-001'),
           department = COALESCE(department, 'Administration')
       WHERE id = $1`,
      [existing.rows[0].id]
    );
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (
       employee_id, first_name, last_name, full_name, email, email_hash, password_hash,
       department, role, is_active, account_status
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Admin', TRUE, 'Active')`,
    ["ADMIN-001", firstName || "Project", lastName, fullName, encryptText(email), emailHash, passwordHash, "Administration"]
  );
}

async function migrateEncryptedColumn({ table, idColumn = "id", valueColumn, hashColumn }) {
  const result = await pool.query(
    `SELECT ${idColumn} AS id, ${valueColumn} AS value
     FROM ${table}
     WHERE ${valueColumn} IS NOT NULL`
  );

  for (const row of result.rows) {
    if (!row.value || isEncrypted(row.value)) {
      continue;
    }

    const encrypted = encryptText(row.value);
    if (hashColumn) {
      await pool.query(
        `UPDATE ${table}
         SET ${valueColumn} = $1, ${hashColumn} = $2
         WHERE ${idColumn} = $3`,
        [encrypted, hashEmail(row.value), row.id]
      );
      continue;
    }

    await pool.query(
      `UPDATE ${table}
       SET ${valueColumn} = $1
       WHERE ${idColumn} = $2`,
      [encrypted, row.id]
    );
  }
}

async function runSecurityBootstrap() {
  await migrateEncryptedColumn({ table: "users", valueColumn: "email", hashColumn: "email_hash" });
  await migrateEncryptedColumn({ table: "clients", valueColumn: "contact_email", hashColumn: "contact_email_hash" });
  await migrateEncryptedColumn({ table: "vendors", valueColumn: "contact_email", hashColumn: "contact_email_hash" });
  await migrateEncryptedColumn({
    table: "project_stakeholders",
    valueColumn: "contact_email",
    hashColumn: "contact_email_hash",
  });
  await migrateEncryptedColumn({ table: "employees", valueColumn: "aadhar_card" });
  await ensureAdminUser();
}

module.exports = {
  ensureAdminUser,
  runSecurityBootstrap,
};
