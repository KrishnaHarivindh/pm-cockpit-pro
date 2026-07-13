const pool = require("../config/db");

exports.getNotesByProject = async (req, res) => {
  const { project_id } = req.params;

  try {
    const result = await pool.query(
      `SELECT
        id,
        project_id AS "projectId",
        title,
        content,
        created_by AS "createdBy",
        created_at AS "createdAt"
      FROM project_notes
      WHERE project_id = $1
      ORDER BY created_at DESC`,
      [project_id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("NOTES FETCH ERROR:", error);
    res.status(500).json({ error: "Failed to fetch notes" });
  }
};

exports.createNote = async (req, res) => {
  const { project_id, title, content = "", created_by = null } = req.body;

  if (!project_id || !title) {
    return res.status(400).json({ error: "project_id and title are required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO project_notes (project_id, title, content, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING
         id,
         project_id AS "projectId",
         title,
         content,
         created_by AS "createdBy",
         created_at AS "createdAt"`,
      [project_id, title, content, created_by]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("NOTE CREATE ERROR:", error);
    res.status(500).json({ error: "Failed to create note" });
  }
};

exports.updateNote = async (req, res) => {
  const { id } = req.params;
  const { title, content = "" } = req.body;

  if (!title) {
    return res.status(400).json({ error: "title is required" });
  }

  try {
    const result = await pool.query(
      `UPDATE project_notes
       SET title = $1, content = $2
       WHERE id = $3
       RETURNING
         id,
         project_id AS "projectId",
         title,
         content,
         created_by AS "createdBy",
         created_at AS "createdAt"`,
      [title, content, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "Note not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("NOTE UPDATE ERROR:", error);
    res.status(500).json({ error: "Failed to update note" });
  }
};

exports.deleteNote = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      "DELETE FROM project_notes WHERE id = $1 RETURNING id",
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "Note not found" });
    }

    res.json({ message: "Note deleted successfully" });
  } catch (error) {
    console.error("NOTE DELETE ERROR:", error);
    res.status(500).json({ error: "Failed to delete note" });
  }
};
