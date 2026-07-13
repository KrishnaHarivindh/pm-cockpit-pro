function calculateProgress(tasks) {
  if (tasks.length === 0) return 0;

  const completed = tasks.filter(t => t.status === "Completed").length;
  return Math.round((completed / tasks.length) * 100);
}

function calculateRAG(progress) {
  if (progress >= 70) return "On Track";
  if (progress >= 40) return "At Risk";
  return "Off Track";
}

module.exports = { calculateProgress, calculateRAG };