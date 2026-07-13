function sentenceCase(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export const generateBusinessRule = async (prompt: string) => {
  const normalized = sentenceCase(prompt);

  if (!normalized) {
    return "Policy details were not provided.";
  }

  return `All project teams must follow this governance rule: ${normalized.replace(/[. ]+$/, "")}. Compliance must be reviewed during the next operating cadence and all exceptions must be documented with an owner and due date.`;
};

export const analyzeRiskPolicy = async (risks: Array<{ title?: string; impact?: string; probability?: string }>) => {
  const riskCount = risks.length;
  const highestImpactRisk =
    risks.find((risk) => String(risk.impact || "").toLowerCase() === "high") ||
    risks[0] ||
    null;

  return {
    summary: riskCount
      ? `${riskCount} risk item(s) reviewed. Highest attention should go to ${highestImpactRisk?.title || "the leading open risk"}.`
      : "No risks were provided for analysis.",
    suggestedPolicy: riskCount
      ? "Escalate high-impact or high-probability risks within 24 hours, assign a mitigation owner, and review status in every steering update."
      : "Create a baseline risk register before applying automated policy analysis.",
    priorityLevel: highestImpactRisk ? String(highestImpactRisk.impact || "Medium") : "Low",
  };
};

export const generateSqlOptimization = async (tableSchema: string) => {
  const hasIndexes = /index/i.test(tableSchema);
  const hasTimestamps = /created_at|updated_at/i.test(tableSchema);

  return [
    "Review high-cardinality lookup columns and add indexes where repeated filters or joins are expected.",
    hasTimestamps
      ? "Use descending indexes on operational timestamp columns that drive dashboard recency queries."
      : "Add lifecycle timestamps to support recent-activity queries and auditability.",
    hasIndexes
      ? "Validate current indexes against actual query paths to remove redundant write-heavy indexes."
      : "Introduce targeted indexes for foreign keys and frequently queried status fields before scaling traffic.",
  ].join(" ");
};
