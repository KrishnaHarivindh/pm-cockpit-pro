const pool = require("../config/db");

async function listRows(query, res, errorMessage) {
  try {
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (error) {
    console.error(errorMessage, error);
    res.status(500).json({ error: errorMessage });
  }
}

function createMasterCrud(tableName, fields, selectQuery) {
  return {
    list: async (req, res) => listRows(selectQuery, res, `Failed to fetch ${tableName}`),
    create: async (req, res) => {
      const columns = fields.join(",");
      const placeholders = fields.map((_, index) => `$${index + 1}`).join(",");
      const values = fields.map((field) => req.body[field] ?? null);

      try {
        const result = await pool.query(
          `INSERT INTO ${tableName} (${columns})
           VALUES (${placeholders})
           RETURNING *`,
          values
        );
        res.status(201).json(result.rows[0]);
      } catch (error) {
        console.error(`${tableName} CREATE ERROR:`, error);
        res.status(500).json({ error: `Failed to create ${tableName}` });
      }
    },
    update: async (req, res) => {
      const sets = fields.map((field, index) => `${field}=$${index + 1}`).join(", ");
      const values = fields.map((field) => req.body[field] ?? null);

      try {
        const result = await pool.query(
          `UPDATE ${tableName}
           SET ${sets}
           WHERE id=$${fields.length + 1}
           RETURNING *`,
          [...values, req.params.id]
        );

        if (!result.rows.length) {
          return res.status(404).json({ error: "Record not found" });
        }

        res.json(result.rows[0]);
      } catch (error) {
        console.error(`${tableName} UPDATE ERROR:`, error);
        res.status(500).json({ error: `Failed to update ${tableName}` });
      }
    },
    remove: async (req, res) => {
      try {
        const result = await pool.query(`DELETE FROM ${tableName} WHERE id=$1 RETURNING id`, [req.params.id]);

        if (!result.rows.length) {
          return res.status(404).json({ error: "Record not found" });
        }

        res.json({ message: "Deleted successfully" });
      } catch (error) {
        console.error(`${tableName} DELETE ERROR:`, error);
        res.status(500).json({ error: `Failed to delete ${tableName}` });
      }
    },
  };
}

const roleCrud = createMasterCrud(
  "roles",
  ["name", "category", "status", "description"],
  `SELECT id, name, category, COALESCE(status, 'Active') AS status, description FROM roles ORDER BY created_at DESC`
);
const vendorCrud = createMasterCrud("vendors", ["name", "category", "contact_email", "phone"], `SELECT id, name, category, contact_email AS "contactEmail", phone FROM vendors ORDER BY created_at DESC`);
const itemCrud = createMasterCrud("item_master", ["code", "name", "category", "unit", "default_cost"], `SELECT id, code, name, category, unit, default_cost AS "defaultCost" FROM item_master ORDER BY created_at DESC`);
const serviceCrud = createMasterCrud("service_master", ["code", "name", "category", "billing_type", "default_rate"], `SELECT id, code, name, category, billing_type AS "billingType", default_rate AS "defaultRate" FROM service_master ORDER BY created_at DESC`);
const clientCrud = createMasterCrud("clients", ["organization_id", "name", "contact_email"], `SELECT id, name, contact_email AS "contactEmail", organization_id AS "organizationId" FROM clients ORDER BY created_at DESC`);
const employeeCrud = createMasterCrud(
  "employees",
  [
    "organization_id",
    "employee_code",
    "full_name",
    "role_id",
    "designation",
    "department",
    "employment_type",
    "cost_per_hour",
    "aadhar_card",
    "join_date",
    "highest_qualification",
    "previous_organization",
    "skills",
  ],
  `SELECT
      e.id,
      e.employee_code AS "employeeCode",
      e.full_name AS "fullName",
      e.role_id AS "roleId",
      r.name AS "roleName",
      e.designation,
      e.department,
      e.employment_type AS "employmentType",
      e.cost_per_hour AS "costPerHour",
      e.aadhar_card AS "aadharCard",
      e.join_date AS "joinDate",
      e.highest_qualification AS "highestQualification",
      e.previous_organization AS "previousOrganization",
      e.skills
    FROM employees e
    LEFT JOIN roles r ON r.id = e.role_id
    ORDER BY e.created_at DESC`
);

exports.roles = roleCrud;
exports.vendors = vendorCrud;
exports.items = itemCrud;
exports.services = serviceCrud;
exports.clients = clientCrud;
exports.employees = employeeCrud;
