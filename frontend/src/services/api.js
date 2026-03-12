import axios from 'axios';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authCredentials = null;

export const setAuthCredentials = (username, password) => {
  authCredentials = { username, password };
  api.defaults.headers.common['Authorization'] = 'Basic ' + btoa(username + ':' + password);
};

export const clearAuthCredentials = () => {
  authCredentials = null;
  delete api.defaults.headers.common['Authorization'];
};

export const authService = {
  login: async (username, password) => {
    setAuthCredentials(username, password);
    localStorage.setItem('tempAuthCreds', JSON.stringify({ username, password }));
    const response = await api.post('/auth/login');
    return response.data;
  },

  logout: async () => {
    await api.post('/auth/logout');
    clearAuthCredentials();
  },

  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export const projectService = {
  getAll: async () => {
    const response = await api.get('/projects');
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/projects/${id}`);
    return response.data;
  },

  create: async (data, file) => {
    const formData = new FormData();
    formData.append('name', data.name);
    if (data.description) formData.append('description', data.description);
    formData.append('sourceType', data.sourceType);
    if (data.sourceType === 'GIT') {
      formData.append('gitUrl', data.gitUrl || '');
    } else if (file) {
      formData.append('file', file);
    }
    const response = await api.post('/projects', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  update: async (id, data, file) => {
    const formData = new FormData();
    formData.append('name', data.name);
    if (data.description != null) formData.append('description', data.description);
    formData.append('sourceType', data.sourceType);
    if (data.sourceType === 'GIT') {
      formData.append('gitUrl', data.gitUrl || '');
    } else if (file) {
      formData.append('file', file);
    }
    const response = await api.put(`/projects/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  updateVisibility: async (id, isPublic) => {
    const response = await api.put(`/projects/${id}/visibility`, { isPublic });
    return response.data;
  },

  delete: async (id) => {
    await api.delete(`/projects/${id}`);
  },
};

export const engagementService = {
  getProjectEngagements: async (projectId) => {
    const response = await api.get(`/engagements/projects/${projectId}`);
    return response.data;
  },

  getById: async (id) => {
    const response = await api.get(`/engagements/${id}`);
    return response.data;
  },

  getFindings: async (id) => {
    const response = await api.get(`/engagements/${id}/findings`);
    return response.data;
  },

  startScan: async (projectId) => {
    const response = await api.post(`/engagements/projects/${projectId}`);
    return response.data;
  },

  delete: async (id) => {
    await api.delete(`/engagements/${id}`);
  },
};

export const findingService = {
  getById: async (id) => {
    const response = await api.get(`/findings/${id}`);
    return response.data;
  },

  updateStatus: async (id, status, comment) => {
    const response = await api.put(`/findings/${id}/status`, {
      status,
      comment,
    });
    return response.data;
  },

  addComment: async (id, text) => {
    const response = await api.post(`/findings/${id}/comments`, { text });
    return response.data;
  },

  getComments: async (id) => {
    const response = await api.get(`/findings/${id}/comments`);
    return response.data;
  },

  search: async (projectIds, severities, statuses) => {
    const params = new URLSearchParams();
    projectIds.forEach((id) => params.append('projectIds', id));
    if (severities && severities.length > 0)
      severities.forEach((s) => params.append('severities', s));
    if (statuses && statuses.length > 0)
      statuses.forEach((s) => params.append('statuses', s));
    const response = await api.get(`/findings/search?${params.toString()}`);
    return response.data;
  },
};

export const vulnerabilityService = {
  getByCveId: async (cveId) => {
    const response = await api.get(`/vulnerabilities/${cveId}`);
    return response.data;
  },
};

export const adminService = {
  getUsers: async () => {
    const response = await api.get('/admin/users');
    return response.data;
  },

  createUser: async (data) => {
    const response = await api.post('/admin/users', data);
    return response.data;
  },

  updateUser: async (id, data) => {
    const response = await api.put(`/admin/users/${id}`, data);
    return response.data;
  },

  deleteUser: async (id) => {
    await api.delete(`/admin/users/${id}`);
  },

  getAuditLogs: async (page = 0, size = 20) => {
    const response = await api.get(`/admin/audit-logs?page=${page}&size=${size}`);
    return response.data;
  },
};

export default api;
