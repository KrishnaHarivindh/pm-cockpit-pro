const pool = require("../config/db");

exports.getClientOptions = async (req, res) => {
  try {
    const clients = await pool.query("SELECT id, name FROM clients ORDER BY name ASC");
    res.json(clients.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch client options" });
  }
};

exports.getProjects = async (req, res) => {
  try {
    const projects = await pool.query(`
      SELECT
        p.id,
        p.name,
        COALESCE(p.project_code, 'PRJ-' || LEFT(REPLACE(p.id::text, '-', ''), 8)) AS code,
        COALESCE(p.project_status,
          CASE
            WHEN COALESCE(p.progress, 0) >= 100 THEN 'Completed'
            WHEN COALESCE(p.start_date, pd.planned_start) IS NULL THEN 'Planning'
            ELSE 'Active'
          END
        ) AS status,
        COALESCE(
          NULLIF(pd.project_manager, ''),
          (
            SELECT e.full_name
            FROM tasks t2
            LEFT JOIN employees e ON e.id = t2.assignee_id
            WHERE t2.project_id = p.id AND e.full_name IS NOT NULL
            ORDER BY t2.created_at ASC
            LIMIT 1
          ),
          'Unassigned'
        ) AS manager,
        COALESCE(p.description, '') AS description,
        COALESCE(p.start_date, pd.planned_start) AS "startDate",
        COALESCE(p.end_date, pd.planned_end) AS "endDate",
        COALESCE(c.name, 'Internal') AS client,
        CASE COALESCE(p.rag_status, '')
          WHEN 'Green' THEN 'On Track'
          WHEN 'Amber' THEN 'At Risk'
          WHEN 'Red' THEN 'Off Track'
          WHEN 'On Track' THEN 'On Track'
          WHEN 'At Risk' THEN 'At Risk'
          WHEN 'Off Track' THEN 'Off Track'
          ELSE 'On Track'
        END AS health,
        COUNT(t.id)::int AS "tasksTotal",
        COUNT(t.id) FILTER (WHERE COALESCE(t.status, 'Pending') <> 'Completed')::int AS "tasksPending"
      FROM projects p
      LEFT JOIN clients c ON c.id = p.client_id
      LEFT JOIN project_definitions pd ON pd.project_id = p.id
      LEFT JOIN tasks t ON t.project_id = p.id
      GROUP BY p.id, c.name, pd.project_manager, pd.planned_start, pd.planned_end
      ORDER BY p.created_at DESC
    `);

    res.json(projects.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch projects" });
  }
};

exports.createProject = async (req, res) => {
  try {
    const {
      organization_id = null,
      client_id = null,
      project_code = null,
      name,
      description = "",
      start_date = null,
      end_date = null,
      budget = null,
      rag_status = "On Track",
      progress = 0,
      project_status = "Active",
    } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Project name is required" });
    }

    const newProject = await pool.query(
      `INSERT INTO projects (
        organization_id,
        client_id,
        project_code,
        name,
        description,
        start_date,
        end_date,
        budget,
        rag_status,
        progress,
        project_status
      )
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      RETURNING *`,
      [
        organization_id,
        client_id,
        project_code,
        name,
        description,
        start_date,
        end_date,
        budget,
        rag_status,
        progress,
        project_status,
      ]
    );

    res.json(newProject.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to create project" });
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const result = await pool.query("DELETE FROM projects WHERE id = $1 RETURNING id, name", [req.params.id]);

    if (!result.rows.length) {
      return res.status(404).json({ error: "Project not found" });
    }

    res.json({ message: "Project deleted successfully", project: result.rows[0] });
  } catch (err) {
    console.error("PROJECT DELETE ERROR:", err);
    res.status(500).json({ error: "Failed to delete project" });
  }
};
