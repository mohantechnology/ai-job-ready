const BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const TOKEN_KEY = "voicebot_token";
const USER_KEY = "voicebot_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function notifyExtensionAuthChanged() {
  try {
    const payload = { token: getToken(), user: getStoredUser() };
    window.dispatchEvent(new CustomEvent("jobready:auth-changed", { detail: payload }));
    window.postMessage({ source: "jobready", type: "auth-changed", ...payload }, window.location.origin);
  } catch {
    // CustomEvent/postMessage can fail in non-browser test environments.
  }
}

export function persistAuth(token, user) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }

  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_KEY);
  }

  notifyExtensionAuthChanged();
}

export function setToken(token) {
  persistAuth(token, token ? getStoredUser() : null);
}

async function request(path, options = {}) {
  const token = getToken();
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...options,
  });

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await response.json() : null;

  if (!response.ok) {
    const message =
      (typeof body?.error === "string" ? body.error : body?.error?.message) ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return body;
}

export function register({ name, email, password }) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
}

export function login({ email, password }) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function logout() {
  return request("/auth/logout", { method: "POST" });
}

export function getMe() {
  return request("/auth/me");
}

export function updateAccount(payload) {
  return request("/auth/account", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function createInterview(payload) {
  return request("/interviews", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getInterview(id) {
  return request(`/interviews/${id}`);
}

export function listInterviews() {
  return request("/interviews");
}

export function listAppliedJobs() {
  return request("/applied-jobs");
}

export function updateAppliedJobStatus(id, status) {
  return request(`/applied-jobs/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function createPracticeInterview(appliedJobId, { research = false } = {}) {
  return request(`/applied-jobs/${appliedJobId}/interviews`, {
    method: "POST",
    body: JSON.stringify({ research }),
  });
}

export function researchAppliedJob(appliedJobId) {
  return request(`/applied-jobs/${appliedJobId}/research`, {
    method: "POST",
  });
}

function rangeQuery(rangeOrOptions = "this_week") {
  const options = typeof rangeOrOptions === "string" ? { range: rangeOrOptions } : rangeOrOptions || {};
  const params = new URLSearchParams({ range: options.range || "this_week" });
  if (options.range === "custom" && options.from && options.to) {
    params.set("from", options.from);
    params.set("to", options.to);
  }
  return params;
}

// Learning progress aggregated across completed interviews.
// range: this_week | last_week | this_month | last_month | all | custom
export function getProgress(rangeOrOptions = "this_week") {
  return request(`/progress?${rangeQuery(rangeOrOptions)}`);
}

// Home dashboard: interview progress plus applied-job pipeline stats.
// range: this_week | last_week | this_month | last_month | all | custom
export function getDashboard(rangeOrOptions = "this_week") {
  return request(`/dashboard?${rangeQuery(rangeOrOptions)}`);
}

export function getUsage(rangeOrOptions = "this_month", page = {}) {
  const params = rangeQuery(rangeOrOptions);
  if (page.limit) params.set("limit", String(page.limit));
  if (page.offset) params.set("offset", String(page.offset));
  return request(`/usage?${params}`);
}

export function reportRealtimeUsage(payload) {
  return request("/usage/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

async function downloadCsv(path, filename) {
  const token = getToken();
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json();
      message = body?.error?.message || body?.error || message;
    } catch {
      // The export response is CSV when it succeeds.
    }
    throw new Error(message);
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadUsageCsv(rangeOrOptions = "this_month") {
  return downloadCsv(`/usage/export?${rangeQuery(rangeOrOptions)}`, "usage.csv");
}

export function getAdminStats(rangeOrOptions = "this_week") {
  return request(`/admin/stats?${rangeQuery(rangeOrOptions)}`);
}

export function listAdminUsers() {
  return request("/admin/users");
}

export function getAdminUser(id) {
  return request(`/admin/users/${id}`);
}

export function getAdminUserUsage(id, rangeOrOptions = "this_month", page = {}) {
  const params = rangeQuery(rangeOrOptions);
  if (page.limit) params.set("limit", String(page.limit));
  if (page.offset) params.set("offset", String(page.offset));
  return request(`/admin/users/${id}/usage?${params}`);
}

export function downloadAdminUserUsageCsv(id, rangeOrOptions = "this_month") {
  return downloadCsv(`/admin/users/${id}/usage/export?${rangeQuery(rangeOrOptions)}`, "usage.csv");
}

export function updateAdminUser(id, payload) {
  return request(`/admin/users/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteAdminUser(id) {
  return request(`/admin/users/${id}`, { method: "DELETE" });
}

export function listManagedModels() {
  return request("/admin/models");
}

// Global admin token usage (all users). Reusable by Manage models and the
// Admin Dashboard visualizer. filters: { apiKeyId | "server", feature, model, provider }
export function getAdminModelUsage(rangeOrOptions = "this_month", filters = {}) {
  const params = rangeQuery(rangeOrOptions);
  if (filters.apiKeyId) params.set("apiKeyId", filters.apiKeyId);
  if (filters.feature) params.set("feature", filters.feature);
  if (filters.model) params.set("model", filters.model);
  if (filters.provider) params.set("provider", filters.provider);
  return request(`/admin/models/usage?${params}`);
}

export function updateManagedModel(featureKey, payload) {
  return request(`/admin/models/${featureKey}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function listApiKeys() {
  return request("/admin/api-keys");
}

export function createApiKey(payload) {
  return request("/admin/api-keys", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteApiKey(id) {
  return request(`/admin/api-keys/${id}`, { method: "DELETE" });
}

export function getLatestResume() {
  return request("/interviews/resume/latest");
}

// Job profile - AI/extension-confirmed candidate facts (each question can
// have multiple saved answers), editable from the "Job profile" tab.
export function getUserProfile() {
  return request("/user/profile");
}

export function getUserProfileFields() {
  return request("/user/profile-fields");
}

export function updateUserProfile(fields) {
  return request("/user/profile", {
    method: "PUT",
    body: JSON.stringify({ fields }),
  });
}

export function deleteUserProfileField(key) {
  return request(`/user/profile/${encodeURIComponent(key)}`, {
    method: "DELETE",
  });
}

export function prefillProfileFromResume(resumeText) {
  return request("/user/profile-from-resume", {
    method: "POST",
    body: JSON.stringify({ resumeText }),
  });
}

export function createRealtimeToken(interviewId) {
  return request("/realtime/token", {
    method: "POST",
    body: JSON.stringify({ interviewId }),
  });
}

export function completeInterview({ interviewId, transcript, endedReason }) {
  return request("/webhook/interview-complete", {
    method: "POST",
    body: JSON.stringify({ interviewId, transcript, endedReason }),
  });
}

// Persists a compressed whiteboard drawing (base64 JPEG data URL) to the DB
// so it can be viewed again later from the Results page. Separate from
// sending it to the voice model, which happens directly over the realtime
// data channel (see useRealtimeInterview.js's submitWhiteboard).
export function uploadWhiteboardSubmission(interviewId, imageDataUrl, questionOrderIndex) {
  return request(`/interviews/${interviewId}/whiteboard`, {
    method: "POST",
    body: JSON.stringify({ imageDataUrl, questionOrderIndex }),
  });
}

// Returns an object URL for a stored whiteboard image - caller is
// responsible for revoking it (URL.revokeObjectURL) when no longer needed.
export async function getWhiteboardSubmissionImageUrl(interviewId, submissionId) {
  const token = getToken();
  const response = await fetch(`${BASE_URL}/interviews/${interviewId}/whiteboard/${submissionId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    throw new Error(`Failed to load whiteboard image (${response.status})`);
  }
  const blob = await response.blob();
  return URL.createObjectURL(blob);
}
