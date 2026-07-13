const pool = require("../config/db");
const fs = require("fs");
const path = require("path");

function resolveUploadPath(storedPath, expectedFolder) {
  if (!storedPath || !storedPath.startsWith(`/uploads/${expectedFolder}/`)) {
    return null;
  }

  const uploadRoot = path.resolve(__dirname, "..", "..", "uploads", expectedFolder);
  const absolutePath = path.resolve(uploadRoot, path.basename(storedPath));
  return absolutePath.startsWith(uploadRoot) ? absolutePath : null;
}

exports.getDocumentsByProject = async (req, res) => {
  const { project_id } = req.params;

  try {
    const result = await pool.query(
      `SELECT
        id,
        project_id AS "projectId",
        file_name AS "fileName",
        file_path AS "filePath",
        current_version AS "currentVersion",
        created_at AS "createdAt"
      FROM documents
      WHERE project_id = $1
      ORDER BY created_at DESC`,
      [project_id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("DOCUMENT FETCH ERROR:", error);
    res.status(500).json({ error: "Failed to fetch documents" });
  }
};

exports.createDocument = async (req, res) => {
  const { project_id, current_version = 1 } = req.body;
  const file = req.file;
  const file_name = file?.originalname;
  const file_path = file ? `/uploads/documents/${path.basename(file.path)}` : "";

  if (!project_id || !file) {
    return res.status(400).json({ error: "project_id and file are required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO documents (project_id, uploaded_by, file_name, file_path, current_version)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         id,
         project_id AS "projectId",
         file_name AS "fileName",
         file_path AS "filePath",
         current_version AS "currentVersion",
         created_at AS "createdAt"`,
      [project_id, req.user?.sub || null, file_name, file_path, current_version]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("DOCUMENT CREATE ERROR:", error);
    res.status(500).json({ error: "Failed to create document" });
  }
};

exports.downloadDocument = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT file_name, file_path
       FROM documents
       WHERE id = $1
       LIMIT 1`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "Document not found" });
    }

    const absolutePath = resolveUploadPath(result.rows[0].file_path, "documents");
    if (!absolutePath || !fs.existsSync(absolutePath)) {
      return res.status(404).json({ error: "Document file not found" });
    }

    res.download(absolutePath, result.rows[0].file_name);
  } catch (error) {
    console.error("DOCUMENT DOWNLOAD ERROR:", error);
    res.status(500).json({ error: "Failed to download document" });
  }
};

exports.deleteDocument = async (req, res) => {
  const { id } = req.params;

  try {
    const existing = await pool.query(
      "SELECT file_path FROM documents WHERE id = $1",
      [id]
    );

    const result = await pool.query(
      "DELETE FROM documents WHERE id = $1 RETURNING id",
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "Document not found" });
    }

    const storedPath = existing.rows[0]?.file_path;
    if (storedPath) {
      const absolutePath = resolveUploadPath(storedPath, "documents");
      if (absolutePath && fs.existsSync(absolutePath)) {
        fs.unlinkSync(absolutePath);
      }
    }

    res.json({ message: "Document deleted successfully" });
  } catch (error) {
    console.error("DOCUMENT DELETE ERROR:", error);
    res.status(500).json({ error: "Failed to delete document" });
  }
};
