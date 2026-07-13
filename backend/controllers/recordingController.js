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

exports.getRecordingsByProject = async (req, res) => {
  const { project_id } = req.params;

  try {
    const result = await pool.query(
      `SELECT
        id,
        project_id AS "projectId",
        meeting_date AS "meetingDate",
        title,
        recording_path AS "recordingPath",
        transcript,
        summary,
        attendees,
        participants_count AS "participantsCount",
        created_at AS "createdAt"
      FROM call_recordings
      WHERE project_id = $1
      ORDER BY meeting_date DESC NULLS LAST, created_at DESC`,
      [project_id]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("RECORDING FETCH ERROR:", error);
    res.status(500).json({ error: "Failed to fetch recordings" });
  }
};

exports.createRecording = async (req, res) => {
  const {
    project_id,
    meeting_date = null,
    title,
    transcript = "",
    summary = "",
    attendees = "",
  } = req.body;
  const file = req.file;
  const recording_path = file ? `/uploads/recordings/${path.basename(file.path)}` : "";
  const attendeeList = attendees
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const participants_count = attendeeList.length;

  if (!project_id || !title || !file) {
    return res.status(400).json({ error: "project_id, title and recording file are required" });
  }

  try {
    const result = await pool.query(
      `INSERT INTO call_recordings (
        project_id,
        meeting_date,
        title,
        recording_path,
        transcript,
        summary,
        attendees,
        participants_count,
        created_by
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING
        id,
        project_id AS "projectId",
        meeting_date AS "meetingDate",
        title,
        recording_path AS "recordingPath",
        transcript,
        summary,
        attendees,
        participants_count AS "participantsCount",
        created_at AS "createdAt"`,
      [
        project_id,
        meeting_date,
        title,
        recording_path,
        transcript,
        summary,
        attendees,
        participants_count,
        req.user?.sub || null,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("RECORDING CREATE ERROR:", error);
    res.status(500).json({ error: "Failed to create recording" });
  }
};

exports.downloadRecording = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT title, recording_path
       FROM call_recordings
       WHERE id = $1
       LIMIT 1`,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "Recording not found" });
    }

    const absolutePath = resolveUploadPath(result.rows[0].recording_path, "recordings");
    if (!absolutePath || !fs.existsSync(absolutePath)) {
      return res.status(404).json({ error: "Recording file not found" });
    }

    res.download(absolutePath);
  } catch (error) {
    console.error("RECORDING DOWNLOAD ERROR:", error);
    res.status(500).json({ error: "Failed to download recording" });
  }
};

exports.deleteRecording = async (req, res) => {
  const { id } = req.params;

  try {
    const existing = await pool.query(
      "SELECT recording_path FROM call_recordings WHERE id = $1",
      [id]
    );

    const result = await pool.query(
      "DELETE FROM call_recordings WHERE id = $1 RETURNING id",
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ error: "Recording not found" });
    }

    const storedPath = existing.rows[0]?.recording_path;
    if (storedPath) {
      const absolutePath = resolveUploadPath(storedPath, "recordings");
      if (absolutePath && fs.existsSync(absolutePath)) {
        fs.unlinkSync(absolutePath);
      }
    }

    res.json({ message: "Recording deleted successfully" });
  } catch (error) {
    console.error("RECORDING DELETE ERROR:", error);
    res.status(500).json({ error: "Failed to delete recording" });
  }
};
