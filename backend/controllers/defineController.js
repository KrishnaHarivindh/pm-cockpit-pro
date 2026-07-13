const pool = require("../config/db");

async function getProjectOverview(projectId) {
  const result = await pool.query(
    `SELECT
      p.id,
      p.name,
      p.project_code AS code,
      p.description,
      p.client_id AS "clientId",
      COALESCE(p.project_status, 'Active') AS status,
      COALESCE(p.start_date, pd.planned_start) AS "startDate",
      COALESCE(p.end_date, pd.planned_end) AS "endDate",
      pd.project_manager AS manager,
      pd.industry_vertical AS "industryVertical",
      pd.priority_level AS "priorityLevel",
      pd.executive_summary AS "executiveSummary",
      pd.planned_start AS "plannedStart",
      pd.planned_end AS "plannedEnd",
      pd.definition_status AS "definitionStatus",
      c.name AS client
    FROM projects p
    LEFT JOIN project_definitions pd ON pd.project_id = p.id
    LEFT JOIN clients c ON c.id = p.client_id
    WHERE p.id = $1`,
    [projectId]
  );

  return result.rows[0] || null;
}

exports.getProjectDefinition = async (req, res) => {
  const { project_id } = req.params;

  try {
    const [overview, scope, milestones, risks, stakeholders, bom, vendors, clients] = await Promise.all([
      getProjectOverview(project_id),
      pool.query(`SELECT id, item, complexity, owner, notes, sort_order AS "sortOrder" FROM project_scope_items WHERE project_id=$1 ORDER BY sort_order, created_at`, [project_id]),
      pool.query(`SELECT id, title, target_date AS "targetDate", status, owner, notes FROM project_milestones WHERE project_id=$1 ORDER BY target_date NULLS LAST, created_at`, [project_id]),
      pool.query(`SELECT id, title, impact, probability, mitigation, owner, status FROM project_risks WHERE project_id=$1 ORDER BY created_at DESC`, [project_id]),
      pool.query(`SELECT id, name, role, influence, contact_email AS "contactEmail", organization FROM project_stakeholders WHERE project_id=$1 ORDER BY created_at DESC`, [project_id]),
      pool.query(`SELECT b.id, b.item_name AS "itemName", b.category, b.quantity, b.unit_cost AS "unitCost", b.notes, b.vendor_id AS "vendorId", v.name AS "vendorName" FROM project_bom_items b LEFT JOIN vendors v ON v.id = b.vendor_id WHERE b.project_id=$1 ORDER BY b.created_at DESC`, [project_id]),
      pool.query(`SELECT id, name FROM vendors ORDER BY name ASC`),
      pool.query(`SELECT id, name FROM clients ORDER BY name ASC`),
    ]);

    if (!overview) {
      return res.status(404).json({ error: "Project not found" });
    }

    res.json({
      overview,
      scope: scope.rows,
      milestones: milestones.rows,
      risks: risks.rows,
      stakeholders: stakeholders.rows,
      bom: bom.rows,
      vendors: vendors.rows,
      clients: clients.rows,
    });
  } catch (error) {
    console.error("DEFINE FETCH ERROR:", error);
    res.status(500).json({ error: "Failed to fetch project definition" });
  }
};

exports.saveProjectOverview = async (req, res) => {
  const { project_id } = req.params;
  const {
    name,
    description = "",
    startDate = null,
    endDate = null,
    manager = "",
    industryVertical = "",
    priorityLevel = "",
    executiveSummary = "",
    plannedStart = null,
    plannedEnd = null,
    definitionStatus = "Draft",
    clientId = null,
    status = "Active",
  } = req.body;

  try {
    const effectiveStartDate = startDate || plannedStart || null;
    const effectiveEndDate = endDate || plannedEnd || null;

    await pool.query(
      `UPDATE projects
       SET name = $1, description = $2, start_date = $3, end_date = $4, client_id = $5, project_status = $6
       WHERE id = $7`,
      [name, description, effectiveStartDate, effectiveEndDate, clientId || null, status, project_id]
    );

    await pool.query(
      `INSERT INTO project_definitions (
        project_id, project_manager, industry_vertical, priority_level,
        executive_summary, planned_start, planned_end, definition_status, updated_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW())
      ON CONFLICT (project_id)
      DO UPDATE SET
        project_manager = EXCLUDED.project_manager,
        industry_vertical = EXCLUDED.industry_vertical,
        priority_level = EXCLUDED.priority_level,
        executive_summary = EXCLUDED.executive_summary,
        planned_start = EXCLUDED.planned_start,
        planned_end = EXCLUDED.planned_end,
        definition_status = EXCLUDED.definition_status,
        updated_at = NOW()`,
      [project_id, manager, industryVertical, priorityLevel, executiveSummary, plannedStart, plannedEnd, definitionStatus]
    );

    const overview = await getProjectOverview(project_id);
    res.json(overview);
  } catch (error) {
    console.error("OVERVIEW SAVE ERROR:", error);
    res.status(500).json({ error: "Failed to save project overview" });
  }
};

function createCrudHandlers(tableName, fields, projectScoped = true) {
  return {
    create: async (req, res) => {
      const values = fields.map((field) => req.body[field] ?? null);
      const columns = projectScoped ? ["project_id", ...fields] : fields;
      const params = projectScoped ? [req.params.project_id, ...values] : values;
      const placeholders = columns.map((_, index) => `$${index + 1}`).join(",");

      try {
        const result = await pool.query(
          `INSERT INTO ${tableName} (${columns.join(",")})
           VALUES (${placeholders})
           RETURNING *`
          , params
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

const scopeHandlers = createCrudHandlers("project_scope_items", ["item", "complexity", "owner", "notes", "sort_order"]);
const milestoneHandlers = createCrudHandlers("project_milestones", ["title", "target_date", "status", "owner", "notes"]);
const riskHandlers = createCrudHandlers("project_risks", ["title", "impact", "probability", "mitigation", "owner", "status"]);
const stakeholderHandlers = createCrudHandlers("project_stakeholders", ["name", "role", "influence", "contact_email", "organization"]);
const bomHandlers = createCrudHandlers("project_bom_items", ["item_name", "category", "quantity", "unit_cost", "vendor_id", "notes"]);

exports.createScopeItem = scopeHandlers.create;
exports.updateScopeItem = scopeHandlers.update;
exports.deleteScopeItem = scopeHandlers.remove;
exports.createMilestone = milestoneHandlers.create;
exports.updateMilestone = milestoneHandlers.update;
exports.deleteMilestone = milestoneHandlers.remove;
exports.createRisk = riskHandlers.create;
exports.updateRisk = riskHandlers.update;
exports.deleteRisk = riskHandlers.remove;
exports.createStakeholder = stakeholderHandlers.create;
exports.updateStakeholder = stakeholderHandlers.update;
exports.deleteStakeholder = stakeholderHandlers.remove;
exports.createBomItem = bomHandlers.create;
exports.updateBomItem = bomHandlers.update;
exports.deleteBomItem = bomHandlers.remove;
