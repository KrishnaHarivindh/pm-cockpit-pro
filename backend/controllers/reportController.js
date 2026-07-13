const pool = require("../config/db");

const COMPLETED_TASK_STATUSES = new Set(["completed", "done", "closed"]);
const CLOSED_RISK_STATUSES = new Set(["closed", "resolved", "mitigated"]);
const COMPLETED_MILESTONE_STATUSES = new Set(["completed", "done"]);
const SEVERITY_ORDER = { Low: 1, Medium: 2, High: 3 };
const BLOCKER_STATUS_COLORS = {
  Pending: "#7C3AED",
  "In Progress": "#F97316",
  Review: "#0EA5E9",
  Completed: "#10B981",
  Other: "#64748B",
};
const PRIORITY_COLORS = {
  Critical: "#DC2626",
  High: "#F59E0B",
  Medium: "#2563EB",
  Low: "#14B8A6",
};
const WINDOW_COLORS = {
  Overdue: "#E11D48",
  "Next 7 Days": "#8B5CF6",
  "Later": "#06B6D4",
};
const RISK_COLORS = {
  High: "#BE123C",
  Medium: "#D97706",
  Low: "#059669",
};

function normalizeHealth(value) {
  switch ((value || "").toLowerCase()) {
    case "green":
    case "on track":
      return "On Track";
    case "amber":
    case "at risk":
      return "At Risk";
    case "red":
    case "off track":
      return "Off Track";
    default:
      return "On Track";
  }
}

function normalizePriority(value) {
  switch ((value || "").toLowerCase()) {
    case "critical":
      return "Critical";
    case "high":
      return "High";
    case "low":
      return "Low";
    default:
      return "Medium";
  }
}

function normalizeTaskStatus(value) {
  const normalized = (value || "").trim().toLowerCase();

  switch (normalized) {
    case "pending":
      return "Pending";
    case "in progress":
      return "In Progress";
    case "review":
      return "Review";
    case "completed":
    case "done":
    case "closed":
      return "Completed";
    default:
      return "Other";
  }
}

function getIsoDate(value) {
  if (!value) return null;
  return new Date(value).toISOString().slice(0, 10);
}

function parseDate(value) {
  const iso = getIsoDate(value);
  return iso ? new Date(`${iso}T00:00:00`) : null;
}

function diffInDays(from, to) {
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

function isCompletedTask(status) {
  return COMPLETED_TASK_STATUSES.has((status || "").toLowerCase());
}

function isClosedRisk(status) {
  return CLOSED_RISK_STATUSES.has((status || "").toLowerCase());
}

function isCompletedMilestone(status) {
  return COMPLETED_MILESTONE_STATUSES.has((status || "").toLowerCase());
}

function getRiskSeverity(impact, probability) {
  const scale = { low: 1, medium: 2, high: 3 };
  const score = Math.max(
    scale[(impact || "").toLowerCase()] || 1,
    scale[(probability || "").toLowerCase()] || 1
  );

  if (score >= 3) return "High";
  if (score === 2) return "Medium";
  return "Low";
}

function makeBarChartData(labels, counts, colors) {
  return labels.map((label) => ({
    name: label,
    value: counts[label] || 0,
    fill: colors[label],
  }));
}

function makePieChartData(labels, counts, colors) {
  return labels
    .map((label) => ({
      name: label,
      value: counts[label] || 0,
      color: colors[label],
    }))
    .filter((entry) => entry.value > 0);
}

function buildRiskRegistryRow(risk, today) {
  const severity = getRiskSeverity(risk.impact, risk.probability);
  const plannedDate = parseDate(risk.planned_end);
  const delayedDays = plannedDate && plannedDate < today ? Math.max(1, diffInDays(plannedDate, today)) : 0;

  return {
    id: risk.id,
    projectId: risk.project_id,
    projectCode: risk.project_code,
    projectName: risk.project_name,
    client: risk.client,
    title: risk.title,
    impact: risk.impact,
    probability: risk.probability,
    severity,
    owner: risk.owner || risk.manager || "Unassigned",
    status: risk.status,
    plannedDate: getIsoDate(risk.planned_end),
    delayedDays,
  };
}

async function fetchRiskRows() {
  return pool.query(`
    SELECT
      r.id,
      r.project_id,
      r.title,
      COALESCE(r.impact, 'Medium') AS impact,
      COALESCE(r.probability, 'Medium') AS probability,
      COALESCE(r.owner, pd.project_manager, 'Unassigned') AS owner,
      COALESCE(r.status, 'Open') AS status,
      COALESCE(p.project_code, 'PRJ-' || LEFT(REPLACE(p.id::text, '-', ''), 8)) AS project_code,
      p.name AS project_name,
      COALESCE(c.name, 'Internal') AS client,
      COALESCE(p.end_date, pd.planned_end) AS planned_end,
      COALESCE(pd.project_manager, 'Unassigned') AS manager
    FROM project_risks r
    INNER JOIN projects p ON p.id = r.project_id
    LEFT JOIN project_definitions pd ON pd.project_id = p.id
    LEFT JOIN clients c ON c.id = p.client_id
    ORDER BY r.created_at DESC
  `);
}

exports.getDashboardSummary = async (req, res) => {
  try {
    const [projectsResult, tasksResult, risksResult, milestonesResult, bomResult] = await Promise.all([
      pool.query(`
        SELECT
          p.id,
          COALESCE(p.project_code, 'PRJ-' || LEFT(REPLACE(p.id::text, '-', ''), 8)) AS code,
          p.name,
          COALESCE(c.name, 'Internal') AS client,
          COALESCE(pd.project_manager, 'Unassigned') AS manager,
          COALESCE(p.start_date, pd.planned_start) AS start_date,
          COALESCE(p.end_date, pd.planned_end) AS end_date,
          CASE COALESCE(p.rag_status, '')
            WHEN 'Green' THEN 'On Track'
            WHEN 'Amber' THEN 'At Risk'
            WHEN 'Red' THEN 'Off Track'
            WHEN 'On Track' THEN 'On Track'
            WHEN 'At Risk' THEN 'At Risk'
            WHEN 'Off Track' THEN 'Off Track'
            ELSE 'On Track'
          END AS health,
          COALESCE(p.progress, 0)::int AS progress
        FROM projects p
        LEFT JOIN clients c ON c.id = p.client_id
        LEFT JOIN project_definitions pd ON pd.project_id = p.id
        ORDER BY p.created_at DESC
      `),
      pool.query(`
        SELECT
          t.id,
          t.project_id,
          t.activity,
          t.due_date,
          COALESCE(t.priority, 'Medium') AS priority,
          COALESCE(t.status, 'Pending') AS status,
          COALESCE(t.blocker, '') AS blocker,
          COALESCE(t.blocker_owner, '') AS blocker_owner,
          COALESCE(t.task_type, 'Build') AS task_type,
          COALESCE(e.full_name, pd.project_manager, 'Unassigned') AS assignee,
          COALESCE(p.project_code, 'PRJ-' || LEFT(REPLACE(p.id::text, '-', ''), 8)) AS project_code,
          p.name AS project_name,
          COALESCE(c.name, 'Internal') AS client
        FROM tasks t
        INNER JOIN projects p ON p.id = t.project_id
        LEFT JOIN project_definitions pd ON pd.project_id = p.id
        LEFT JOIN clients c ON c.id = p.client_id
        LEFT JOIN employees e ON e.id = t.assignee_id
        ORDER BY t.due_date NULLS LAST, t.created_at DESC
      `),
      pool.query(`
        SELECT
          r.id,
          r.project_id,
          r.title,
          COALESCE(r.impact, 'Medium') AS impact,
          COALESCE(r.probability, 'Medium') AS probability,
          COALESCE(r.owner, pd.project_manager, 'Unassigned') AS owner,
          COALESCE(r.status, 'Open') AS status,
          COALESCE(p.project_code, 'PRJ-' || LEFT(REPLACE(p.id::text, '-', ''), 8)) AS project_code,
          p.name AS project_name,
          COALESCE(c.name, 'Internal') AS client,
          COALESCE(p.end_date, pd.planned_end) AS planned_end,
          COALESCE(pd.project_manager, 'Unassigned') AS manager
        FROM project_risks r
        INNER JOIN projects p ON p.id = r.project_id
        LEFT JOIN project_definitions pd ON pd.project_id = p.id
        LEFT JOIN clients c ON c.id = p.client_id
        ORDER BY r.created_at DESC
      `),
      pool.query(`
        SELECT
          m.id,
          m.project_id,
          m.title,
          m.target_date,
          COALESCE(m.status, 'Planned') AS status,
          COALESCE(m.owner, pd.project_manager, 'Unassigned') AS owner,
          COALESCE(m.notes, '') AS notes,
          COALESCE(p.project_code, 'PRJ-' || LEFT(REPLACE(p.id::text, '-', ''), 8)) AS project_code,
          p.name AS project_name,
          COALESCE(c.name, 'Internal') AS client
        FROM project_milestones m
        INNER JOIN projects p ON p.id = m.project_id
        LEFT JOIN project_definitions pd ON pd.project_id = p.id
        LEFT JOIN clients c ON c.id = p.client_id
        ORDER BY m.target_date NULLS LAST, m.created_at DESC
      `),
      pool.query(`
        SELECT
          b.id,
          b.project_id,
          COALESCE(p.project_code, 'PRJ-' || LEFT(REPLACE(p.id::text, '-', ''), 8)) AS project_code,
          b.item_name,
          b.vendor_id,
          COALESCE(v.name, pd.project_manager, 'Unassigned') AS owner,
          p.name AS project_name
        FROM project_bom_items b
        INNER JOIN projects p ON p.id = b.project_id
        LEFT JOIN vendors v ON v.id = b.vendor_id
        LEFT JOIN project_definitions pd ON pd.project_id = p.id
        ORDER BY CASE WHEN b.vendor_id IS NULL THEN 0 ELSE 1 END, b.created_at DESC
      `),
    ]);

    const projects = projectsResult.rows.map((project) => ({
      ...project,
      health: normalizeHealth(project.health),
    }));
    const tasks = tasksResult.rows;
    const risks = risksResult.rows.filter((risk) => !isClosedRisk(risk.status));
    const milestones = milestonesResult.rows.filter((milestone) => !isCompletedMilestone(milestone.status));
    const bomItems = bomResult.rows;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const openTasks = tasks.filter((task) => !isCompletedTask(task.status));
    const blockedTasks = openTasks.filter((task) => task.blocker.trim().length > 0);

    const projectLookup = new Map(projects.map((project) => [project.id, project]));
    const delayedDaysByProject = new Map();
    const activityPool = [];
    const delayedActivities = [];

    for (const task of openTasks) {
      const plannedDate = parseDate(task.due_date);
      if (!plannedDate) continue;

      const baseActivity = {
        id: task.id,
        activityType: "task",
        name: task.activity,
        description: `${task.task_type} task${task.blocker ? ` • Blocker: ${task.blocker}` : ""}`,
        plannedDate: getIsoDate(task.due_date),
        assignee: task.assignee,
        projectId: task.project_id,
        projectCode: task.project_code,
        projectName: task.project_name,
        client: task.client,
        sortDate: plannedDate,
      };

      if (plannedDate < today) {
        const delayedDays = Math.max(1, diffInDays(plannedDate, today));
        delayedActivities.push({ ...baseActivity, delayedDays });

        const current = delayedDaysByProject.get(task.project_id) || 0;
        delayedDaysByProject.set(task.project_id, Math.max(current, delayedDays));
      } else {
        activityPool.push(baseActivity);
      }
    }

    for (const milestone of milestones) {
      const plannedDate = parseDate(milestone.target_date);
      if (!plannedDate) continue;

      const baseActivity = {
        id: `milestone-${milestone.id}`,
        activityType: "milestone",
        name: milestone.title,
        description: milestone.notes || `Milestone • ${milestone.status}`,
        plannedDate: getIsoDate(milestone.target_date),
        assignee: milestone.owner,
        projectId: milestone.project_id,
        projectCode: milestone.project_code,
        projectName: milestone.project_name,
        client: milestone.client,
        sortDate: plannedDate,
      };

      if (plannedDate < today) {
        const delayedDays = Math.max(1, diffInDays(plannedDate, today));
        delayedActivities.push({ ...baseActivity, delayedDays });

        const current = delayedDaysByProject.get(milestone.project_id) || 0;
        delayedDaysByProject.set(milestone.project_id, Math.max(current, delayedDays));
      } else {
        activityPool.push(baseActivity);
      }
    }

    const blockerCounts = blockedTasks.reduce((acc, task) => {
      const label = normalizeTaskStatus(task.status);
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});

    const ticketCounts = openTasks.reduce((acc, task) => {
      const label = normalizePriority(task.priority);
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});

    const dueWindowCounts = openTasks.reduce((acc, task) => {
      const plannedDate = parseDate(task.due_date);
      if (!plannedDate) return acc;

      const dayDelta = diffInDays(today, plannedDate);
      const label = dayDelta < 0 ? "Overdue" : dayDelta <= 7 ? "Next 7 Days" : "Later";
      acc[label] = (acc[label] || 0) + 1;
      return acc;
    }, {});

    const riskSeverityCounts = risks.reduce((acc, risk) => {
      const severity = getRiskSeverity(risk.impact, risk.probability);
      acc[severity] = (acc[severity] || 0) + 1;
      return acc;
    }, {});

    const riskyProjects = new Map();

    for (const risk of risks) {
      const severity = getRiskSeverity(risk.impact, risk.probability);
      const plannedDate = parseDate(risk.planned_end);
      const plannedDelay = plannedDate && plannedDate < today ? Math.max(1, diffInDays(plannedDate, today)) : 0;
      const existing = riskyProjects.get(risk.project_id);

      if (!existing || SEVERITY_ORDER[severity] > SEVERITY_ORDER[existing.status]) {
        riskyProjects.set(risk.project_id, {
          id: risk.project_id,
          projectCode: risk.project_code,
          name: risk.project_name,
          status: severity,
          owner: risk.owner || risk.manager || "Unassigned",
          plannedDate: getIsoDate(risk.planned_end),
          delayedDays: Math.max(delayedDaysByProject.get(risk.project_id) || 0, plannedDelay),
        });
      } else if (existing && !existing.plannedDate && risk.planned_end) {
        existing.plannedDate = getIsoDate(risk.planned_end);
        existing.delayedDays = Math.max(existing.delayedDays || 0, plannedDelay);
      } else if (existing) {
        existing.delayedDays = Math.max(existing.delayedDays || 0, plannedDelay);
      }
    }

    for (const project of projects) {
      if (project.health === "On Track") continue;

      const fallbackSeverity = project.health === "Off Track" ? "High" : "Medium";
      const plannedDateObject = parseDate(project.end_date);
      const plannedDelay = plannedDateObject && plannedDateObject < today ? Math.max(1, diffInDays(plannedDateObject, today)) : 0;
      const existing = riskyProjects.get(project.id);
      const delayedDays = Math.max(delayedDaysByProject.get(project.id) || 0, plannedDelay);
      const plannedDate = getIsoDate(project.end_date);

      if (!existing) {
        riskyProjects.set(project.id, {
          id: project.id,
          projectCode: project.code,
          name: project.name,
          status: fallbackSeverity,
          owner: project.manager || "Unassigned",
          plannedDate,
          delayedDays,
        });
        continue;
      }

      if (SEVERITY_ORDER[fallbackSeverity] > SEVERITY_ORDER[existing.status]) {
        existing.status = fallbackSeverity;
      }

      existing.delayedDays = Math.max(existing.delayedDays || 0, delayedDays);
      existing.plannedDate = existing.plannedDate || plannedDate;
      existing.owner = existing.owner || project.manager || "Unassigned";
    }

    const totalProjects = projects.length;
    const atRisk = riskyProjects.size;
    const onTrack = Math.max(totalProjects - atRisk, 0);

    const response = {
      updatedAt: new Date().toISOString(),
      kpis: {
        totalProjects,
        onTrack,
        atRisk,
        openTickets: openTasks.length,
        blockers: blockedTasks.length,
      },
      blockerDistribution: makePieChartData(
        ["Pending", "In Progress", "Review", "Completed", "Other"],
        blockerCounts,
        BLOCKER_STATUS_COLORS
      ),
      ticketsByPriority: makeBarChartData(
        ["Critical", "High", "Medium", "Low"],
        ticketCounts,
        PRIORITY_COLORS
      ),
      taskDueWindows: makeBarChartData(
        ["Overdue", "Next 7 Days", "Later"],
        dueWindowCounts,
        WINDOW_COLORS
      ),
      riskSeverityMix: makePieChartData(
        ["High", "Medium", "Low"],
        riskSeverityCounts,
        RISK_COLORS
      ),
      projectsOnRisk: Array.from(riskyProjects.values())
        .sort((a, b) => {
          const severityDiff = SEVERITY_ORDER[b.status] - SEVERITY_ORDER[a.status];
          if (severityDiff !== 0) return severityDiff;
          return (b.delayedDays || 0) - (a.delayedDays || 0);
        })
        .slice(0, 5),
      dependenciesToClear: bomItems
        .map((item) => ({
          id: item.id,
          projectId: item.project_id,
          projectCode: item.project_code,
          item: item.item_name,
          projectName: item.project_name,
          owner: item.owner || "Unassigned",
          status: item.vendor_id ? "In Progress" : "Pending",
        }))
        .slice(0, 5),
      upcomingActivities: activityPool
        .sort((a, b) => a.sortDate.getTime() - b.sortDate.getTime())
        .slice(0, 6)
        .map(({ sortDate, ...activity }) => activity),
      delayedActivities: delayedActivities
        .sort((a, b) => {
          const delayDiff = (b.delayedDays || 0) - (a.delayedDays || 0);
          if (delayDiff !== 0) return delayDiff;
          return a.sortDate.getTime() - b.sortDate.getTime();
        })
        .slice(0, 6)
        .map(({ sortDate, ...activity }) => activity),
      blockerActivities: blockedTasks
        .map((task) => ({
          id: task.id,
          activityType: "task",
          name: task.activity,
          description: task.blocker || "Blocked task",
          plannedDate: getIsoDate(task.due_date),
          assignee: task.blocker_owner || task.assignee,
          projectId: task.project_id,
          projectCode: task.project_code,
          projectName: task.project_name,
          client: task.client,
        }))
        .slice(0, 8),
    };

    res.json(response);
  } catch (error) {
    console.error("DASHBOARD SUMMARY ERROR:", error);
    res.status(500).json({ error: "Failed to fetch dashboard summary" });
  }
};

exports.getRiskRegistry = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const risksResult = await fetchRiskRows();
    const risks = risksResult.rows
      .filter((risk) => !isClosedRisk(risk.status))
      .map((risk) => buildRiskRegistryRow(risk, today))
      .sort((a, b) => {
        const severityDiff = SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity];
        if (severityDiff !== 0) return severityDiff;
        return (b.delayedDays || 0) - (a.delayedDays || 0);
      });

    res.json(risks);
  } catch (error) {
    console.error("RISK REGISTRY ERROR:", error);
    res.status(500).json({ error: "Failed to fetch risk registry" });
  }
};
