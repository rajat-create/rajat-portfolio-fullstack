/**
 * Centralized REST API client for the Rajat.dev Full-Stack Portfolio.
 */

const API_BASE = "/api";

export function escapeHtml(value) {
  const str = String(value ?? "");
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export async function apiRequest(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.field = data.field || "";
    throw err;
  }

  return data;
}

export const portfolioApi = {
  getHealth: () => apiRequest("/health"),
  getOverview: () => apiRequest("/portfolio"),
  getProjects: (category = "All", search = "") => {
    const params = new URLSearchParams();
    if (category && category !== "All") params.set("category", category);
    if (search.trim()) params.set("q", search.trim());
    const qs = params.toString();
    return apiRequest(`/projects${qs ? `?${qs}` : ""}`);
  },
  submitContact: (payload) =>
    apiRequest("/contact", { method: "POST", body: payload }),
  recordView: (pagePath = "/") =>
    apiRequest("/analytics/view", {
      method: "POST",
      body: { page_path: pagePath },
    }),
};

export const adminApi = {
  login: (username, password) =>
    apiRequest("/admin/login", {
      method: "POST",
      body: { username, password },
    }),
  getDashboard: (token) => apiRequest("/admin/dashboard", { token }),
  createProject: (token, payload) =>
    apiRequest("/admin/projects", { method: "POST", token, body: payload }),
  deleteProject: (token, projectId) =>
    apiRequest(`/admin/projects/${projectId}`, { method: "DELETE", token }),
  createSkill: (token, payload) =>
    apiRequest("/admin/skills", { method: "POST", token, body: payload }),
  deleteSkill: (token, skillId) =>
    apiRequest(`/admin/skills/${skillId}`, { method: "DELETE", token }),
  updateMessageStatus: (token, messageId, status) =>
    apiRequest(`/admin/messages/${messageId}`, {
      method: "PATCH",
      token,
      body: { status },
    }),
  deleteMessage: (token, messageId) =>
    apiRequest(`/admin/messages/${messageId}`, { method: "DELETE", token }),
};
