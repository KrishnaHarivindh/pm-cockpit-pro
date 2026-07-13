const pool = require("../config/db");
const { calculateProgress, calculateRAG } = require("../utils/progressCalculator");

function normalizeTaskPayload(task) {
  return {
    id: task.id,
    activity: task.activity || "",
    assignee: task.assignee || null,
    dueDate: task.dueDate || null,
    priority: task.priority || "Medium",
    status: task.status || "Pending",
    blocker: task.blocker || "",
    blockerOwner: task.blockerOwner || "",
    sprint: task.sprint || null,
    taskType: task.taskType || "Build",
    position: Number.isInteger(task.position) ? task.position : 0,
  };
}

/*
-----------------------------------------
SAVE OR UPDATE TASKS
-----------------------------------------
*/

exports.bulkSaveTasks = async (req, res) => {

  const { project_id, tasks } = req.body || {};

  if (!project_id || !Array.isArray(tasks)) {
    return res.status(400).json({ error: "project_id or tasks missing" });
  }

  const client = await pool.connect();

  try {

    await client.query("BEGIN");

    for (const rawTask of tasks) {
      const task = normalizeTaskPayload(rawTask);

      if (!task.id || !task.activity) {
        throw new Error("Each task must include id and activity");
      }

      let sprintId = null;

      if (task.sprint) {
        const sprintResult = await client.query(
          "SELECT id FROM sprints WHERE project_id=$1 AND name=$2",
          [project_id, task.sprint]
        );

        if (sprintResult.rows.length) {
          sprintId = sprintResult.rows[0].id;
        } else {
          const createdSprint = await client.query(
            `INSERT INTO sprints (project_id, name)
             VALUES ($1, $2)
             RETURNING id`,
            [project_id, task.sprint]
          );
          sprintId = createdSprint.rows[0].id;
        }
      }

      const emp = await client.query(
        "SELECT id FROM employees WHERE full_name=$1",
        [task.assignee]
      );

      const assigneeId = emp.rows.length ? emp.rows[0].id : null;

      const existing = await client.query(
        "SELECT status FROM tasks WHERE id=$1",
        [task.id]
      );

      if (existing.rows.length === 0) {
        await client.query(
          `INSERT INTO tasks
          (id, project_id, sprint_id, activity, assignee_id, due_date, priority, status, blocker, blocker_owner, task_type, position)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
          [
            task.id,
            project_id,
            sprintId,
            task.activity,
            assigneeId,
            task.dueDate,
            task.priority,
            task.status,
            task.blocker,
            task.blockerOwner,
            task.taskType,
            task.position ?? 0
          ]
        );

        await client.query(
          `INSERT INTO task_status_history
           (task_id, old_status, new_status)
           VALUES ($1,$2,$3)`,
          [task.id, null, task.status]
        );

      } else {

        const oldStatus = existing.rows[0].status;

        await client.query(
          `UPDATE tasks
           SET sprint_id=$1,
               activity=$2,
               assignee_id=$3,
               due_date=$4,
               priority=$5,
               status=$6,
               blocker=$7,
               blocker_owner=$8,
               task_type=$9,
               position=$10,
               updated_at=NOW()
           WHERE id=$11`,
          [
            sprintId,
            task.activity,
            assigneeId,
            task.dueDate,
            task.priority,
            task.status,
            task.blocker,
            task.blockerOwner,
            task.taskType,
            task.position ?? 0,
            task.id
          ]
        );

        if (oldStatus !== task.status) {
          await client.query(
            `INSERT INTO task_status_history
             (task_id, old_status, new_status)
             VALUES ($1,$2,$3)`,
            [task.id, oldStatus, task.status]
          );
        }
      }
    }

    const taskResult = await client.query(
      "SELECT status FROM tasks WHERE project_id=$1",
      [project_id]
    );

    const progress = calculateProgress(taskResult.rows);
    const rag = calculateRAG(progress);

    await client.query(
      "UPDATE projects SET progress=$1, rag_status=$2 WHERE id=$3",
      [progress, rag, project_id]
    );

    await client.query("COMMIT");

    res.json({ message: "Tasks saved successfully" });

  } catch (err) {

    await client.query("ROLLBACK");
    console.error("SAVE ERROR:", err);

    res.status(500).json({ error: err.message });

  } finally {
    client.release();
  }
};


/*
-----------------------------------------
GET TASKS
-----------------------------------------
*/

exports.getTasksByProject = async (req, res) => {

  const { project_id } = req.params;

  try {

    const result = await pool.query(
      `SELECT 
        t.id,
        t.activity,
        t.status,
        t.priority,
        t.due_date AS "dueDate",
        t.blocker,
        t.blocker_owner AS "blockerOwner",
        t.task_type AS "taskType",
        t.position,
        COALESCE(s.name, '') AS sprint,
        COALESCE(e.full_name, '') AS assignee
       FROM tasks t
       LEFT JOIN employees e ON t.assignee_id = e.id
       LEFT JOIN sprints s ON t.sprint_id = s.id
       WHERE t.project_id = $1
       ORDER BY t.position`,
      [project_id]
    );

    res.json(result.rows);

  } catch (err) {

    console.error("FETCH ERROR:", err);
    res.status(500).json({ error: err.message });

  }
};


/*
-----------------------------------------
DELETE TASK
-----------------------------------------
*/

exports.deleteTask = async (req, res) => {

  const { id } = req.params;
  const client = await pool.connect();

  try {

    await client.query("BEGIN");

    const taskResult = await client.query(
      "SELECT project_id FROM tasks WHERE id=$1",
      [id]
    );

    if (!taskResult.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Task not found" });
    }

    const projectId = taskResult.rows[0].project_id;

    await client.query("DELETE FROM task_status_history WHERE task_id=$1", [id]);
    await client.query("DELETE FROM tasks WHERE id=$1", [id]);

    const remainingTasks = await client.query(
      "SELECT status FROM tasks WHERE project_id=$1",
      [projectId]
    );

    const progress = calculateProgress(remainingTasks.rows);
    const rag = calculateRAG(progress);

    await client.query(
      "UPDATE projects SET progress=$1, rag_status=$2 WHERE id=$3",
      [progress, rag, projectId]
    );

    await client.query("COMMIT");

    res.json({ message: "Task deleted successfully" });

  } catch (err) {

    await client.query("ROLLBACK");
    console.error("DELETE ERROR:", err);
    res.status(500).json({ error: err.message });

  } finally {
    client.release();
  }
};

exports.getTaskHistoryByProject = async (req, res) => {
  const { project_id } = req.params;

  try {
    const result = await pool.query(
      `SELECT
        h.id,
        h.task_id AS "taskId",
        t.activity,
        h.old_status AS "oldStatus",
        h.new_status AS "newStatus",
        h.changed_at AS "changedAt"
      FROM task_status_history h
      INNER JOIN tasks t ON t.id = h.task_id
      WHERE t.project_id = $1
      ORDER BY h.changed_at DESC
      LIMIT 50`,
      [project_id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("HISTORY ERROR:", err);
    res.status(500).json({ error: err.message });
  }
};
