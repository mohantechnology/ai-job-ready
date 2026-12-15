// Shared token-usage labels/formatters (user Usage page, Manage models,
// and the future Admin Dashboard visualizer).

export const FEATURE_LABELS = {
  form_fill: "Form fill",
  job_extract: "Job extract",
  job_summary: "Job summary",
  resume_prefill: "Resume prefill",
  job_research: "Job research",
  question_generation: "Question generation",
  interview_grading: "Interview grading",
  realtime_interview: "Voice interview",
};

export function featureLabel(feature) {
  return FEATURE_LABELS[feature] || feature || "Unknown";
}

function trimNumber(number, digits) {
  return number.toFixed(digits).replace(/\.0$/, "");
}

export function formatTokens(value) {
  const number = Number(value) || 0;
  const abs = Math.abs(number);
  if (abs >= 1_000_000) return `${trimNumber(number / 1_000_000, abs >= 10_000_000 ? 0 : 1)}M`;
  if (abs >= 1_000) return `${trimNumber(number / 1_000, abs >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(number));
}

export function formatExact(value) {
  return new Intl.NumberFormat().format(Number(value) || 0);
}
