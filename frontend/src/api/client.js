const RAW_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  'https://rajat-portfolio-fullstack-backend.onrender.com/api'
).replace(/\/+$/, '');
const BASE_URL = RAW_BASE_URL.endsWith('/api')
  ? RAW_BASE_URL
  : `${RAW_BASE_URL}/api`;
const TOKEN_KEY = 'rajat_portfolio_admin_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && endpoint !== '/admin/login') {
    clearToken();
    window.dispatchEvent(new Event('admin:unauthorized'));
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }
  return data;
}

export const publicApi = {
  getHealth: () => apiRequest('/health'),
  getPortfolio: () => apiRequest('/portfolio'),
  getProjects: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiRequest(`/projects${query ? `?${query}` : ''}`);
  },
  getProjectBySlug: (slug) => apiRequest(`/projects/${slug}`),
  getResumeDownloadUrl: () => `${BASE_URL}/resume/download`,
  sendContact: (payload) =>
    apiRequest('/contact', { method: 'POST', body: JSON.stringify(payload) }),
  trackEvent: (payload) =>
    apiRequest('/analytics/event', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).catch(() => {}),
};

export const adminApi = {
  login: (credentials) =>
    apiRequest('/admin/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  getDashboard: () => apiRequest('/admin/dashboard'),
  uploadFile: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest('/admin/upload', { method: 'POST', body: formData });
  },
  updateProfile: (payload) =>
    apiRequest('/admin/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  createProject: (payload) =>
    apiRequest('/admin/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (id, payload) =>
    apiRequest(`/admin/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  reorderProjects: (orderedIds) =>
    apiRequest('/admin/projects/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds }),
    }),
  deleteProject: (id) =>
    apiRequest(`/admin/projects/${id}`, { method: 'DELETE' }),
  createSkill: (payload) =>
    apiRequest('/admin/skills', { method: 'POST', body: JSON.stringify(payload) }),
  deleteSkill: (id) =>
    apiRequest(`/admin/skills/${id}`, { method: 'DELETE' }),
  updateMessageStatus: (id, status) =>
    apiRequest(`/admin/messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteMessage: (id) =>
    apiRequest(`/admin/messages/${id}`, { method: 'DELETE' }),
};
