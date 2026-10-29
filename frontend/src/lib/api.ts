import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

// ─── Token storage ────────────────────────────────────────────────────────────
const TOKEN_KEY = 'oos_access_token';
const REFRESH_KEY = 'oos_refresh_token';

export const tokenStore = {
  getAccess: () => (typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null),
  getRefresh: () => (typeof window !== 'undefined' ? localStorage.getItem(REFRESH_KEY) : null),
  set: (access: string, refresh: string) => {
    localStorage.setItem(TOKEN_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// ─── Axios instance ───────────────────────────────────────────────────────────
export const api: AxiosInstance = axios.create({
  baseURL: `${API_URL}/api/v1`,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach token
api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor — refresh on 401
let isRefreshing = false;
let queue: Array<{ resolve: (v: string) => void; reject: (e: unknown) => void }> = [];

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry) {
      const refreshToken = tokenStore.getRefresh();
      if (!refreshToken) {
        tokenStore.clear();
        window.location.href = '/auth/login';
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          queue.push({ resolve, reject });
        }).then((token) => {
          original.headers = { ...original.headers, Authorization: `Bearer ${token}` };
          return api(original);
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const { data } = await axios.post(`${API_URL}/api/v1/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefresh } = data.data;
        tokenStore.set(accessToken, newRefresh);
        queue.forEach((p) => p.resolve(accessToken));
        queue = [];
        original.headers = { ...original.headers, Authorization: `Bearer ${accessToken}` };
        return api(original);
      } catch (refreshError) {
        queue.forEach((p) => p.reject(refreshError));
        queue = [];
        tokenStore.clear();
        window.location.href = '/auth/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

// ─── Typed API helpers ────────────────────────────────────────────────────────
export function extractData<T>(res: { data: { data: T } }): T {
  return res.data.data;
}

// ─── Auth endpoints ───────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then((r) => r.data.data),
  register: (data: { email: string; password: string; firstName: string; lastName: string }) =>
    api.post('/auth/register', data).then((r) => r.data.data),
  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),
  me: () => api.get('/auth/me').then((r) => r.data.data),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) => api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token: string) => api.post('/auth/verify-email', { token }),
};

// ─── Jobs endpoints ───────────────────────────────────────────────────────────
export const jobsApi = {
  list: (params?: Record<string, unknown>) => api.get('/jobs', { params }).then((r) => r.data.data),
  get: (id: string) => api.get(`/jobs/${id}`).then((r) => r.data.data),
  scrapeFull: (id: string) => api.post(`/jobs/${id}/scrape-full`, {}, { timeout: 30_000 }).then((r) => r.data.data),
  applications: (params?: Record<string, unknown>) => api.get('/jobs/applications', { params }).then((r) => r.data.data),
  createApplication: (data: unknown) => api.post('/jobs/applications', data).then((r) => r.data.data),
  updateApplication: (id: string, data: unknown) => api.patch(`/jobs/applications/${id}`, data).then((r) => r.data.data),
};

export const settingsApi = {
  getIntegrations: () => api.get('/settings/integrations').then((r) => r.data.data),
  updateIntegrations: (data: Record<string, string>) => api.post('/settings/integrations', data).then((r) => r.data.data),
};

// ─── Companies endpoints ─────────────────────────────────────────────────────
export const companiesApi = {
  list: (params?: Record<string, unknown>) => api.get('/companies', { params }).then((r) => r.data.data),
  categories: () => api.get('/companies/categories').then((r) => r.data.data),
  countries: () => api.get('/companies/countries').then((r) => r.data.data),
  stats: () => api.get('/companies/stats').then((r) => r.data.data),
};

// ─── Analytics endpoints ──────────────────────────────────────────────────────
export const analyticsApi = {
  dashboard: () => api.get('/analytics/dashboard').then((r) => r.data.data),
  admin: () => api.get('/analytics/admin').then((r) => r.data.data),
};

// ─── Leads endpoints ─────────────────────────────────────────────────────────
export const leadsApi = {
  list: (params?: Record<string, unknown>) => api.get('/leads', { params }).then((r) => r.data.data),
  get: (id: string) => api.get(`/leads/${id}`).then((r) => r.data.data),
  create: (data: unknown) => api.post('/leads', data).then((r) => r.data.data),
  update: (id: string, data: unknown) => api.patch(`/leads/${id}`, data).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/leads/${id}`).then((r) => r.data.data),
  audit: (id: string) => api.post(`/leads/${id}/audit`, {}, { timeout: 60000 }).then((r) => r.data.data),
  pitch: (id: string) => api.post(`/leads/${id}/pitch`, {}, { timeout: 60000 }).then((r) => r.data.data),
};

// ─── CRM endpoints ───────────────────────────────────────────────────────────
export const crmApi = {
  list: (params?: Record<string, unknown>) => api.get('/crm', { params }).then((r) => r.data.data),
  get: (id: string) => api.get(`/crm/${id}`).then((r) => r.data.data),
  create: (data: unknown) => api.post('/crm', data).then((r) => r.data.data),
  update: (id: string, data: unknown) => api.patch(`/crm/${id}`, data).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/crm/${id}`).then((r) => r.data.data),
  tasks: (params?: Record<string, unknown>) => api.get('/crm/tasks/list', { params }).then((r) => r.data.data),
  createTask: (data: unknown) => api.post('/crm/tasks', data).then((r) => r.data.data),
  updateTask: (id: string, data: unknown) => api.patch(`/crm/tasks/${id}`, data).then((r) => r.data.data),
  deleteTask: (id: string) => api.delete(`/crm/tasks/${id}`).then((r) => r.data.data),
};

// ─── Freelance endpoints ─────────────────────────────────────────────────────
export const freelanceApi = {
  list: (params?: Record<string, unknown>) => api.get('/freelance', { params }).then((r) => r.data.data),
  get: (id: string) => api.get(`/freelance/${id}`).then((r) => r.data.data),
  create: (data: unknown) => api.post('/freelance', data).then((r) => r.data.data),
  generate: (data: unknown) => api.post('/freelance/generate', data, { timeout: 60000 }).then((r) => r.data.data),
  update: (id: string, data: unknown) => api.patch(`/freelance/${id}`, data).then((r) => r.data.data),
  delete: (id: string) => api.delete(`/freelance/${id}`).then((r) => r.data.data),
};

// ─── AI endpoints ─────────────────────────────────────────────────────────────
export const aiApi = {
  run: (agentType: string, message: string, context?: unknown, sessionId?: string) =>
    api.post('/ai/run', { agentType, message, context, sessionId }).then((r) => r.data.data),
  chat: (payload: { agentType?: string; message: string; context?: unknown; sessionId?: string }) =>
    api.post('/ai/chat', payload).then((r) => r.data.data),
  sessions: () => api.get('/ai/sessions').then((r) => r.data.data),
  getSession: (id: string) => api.get(`/ai/sessions/${id}`).then((r) => r.data.data),
  deleteSession: (id: string) => api.delete(`/ai/sessions/${id}`).then((r) => r.data.data),
};

// ─── Resume endpoints ─────────────────────────────────────────────────────────
export const resumeApi = {
  list: () => api.get('/resume').then((r) => r.data.data),
  status: () => api.get('/resume/status').then((r) => r.data.data),
  runs: () => api.get('/resume/runs').then((r) => r.data.data),
  atsScore: (resumeText: string, jobDescription: string) =>
    api.post('/resume/ats-score', { resumeText, jobDescription }).then((r) => r.data.data),
  getBase: () => api.get('/resume/base').then((r) => r.data.data),
  saveBase: (rawText: string) => api.put('/resume/base', { rawText }).then((r) => r.data.data),
  jobMatches: () => api.get('/resume/job-matches').then((r) => r.data.data),
  tailor: (payload: {
    resumeText: string;
    jobDescription: string;
    jobTitle?: string;
    company?: string;
    save?: boolean;
  }) => api.post('/resume/tailor', payload).then((r) => r.data.data),
  discoverJobs: (query?: string) =>
    api.post('/resume/discover-jobs', { query: query || undefined }, { timeout: 180_000 }).then((r) => r.data.data),
  generateCoverLetter: (payload: {
    resumeText: string;
    jobDescription: string;
    jobTitle?: string;
    company?: string;
  }) => api.post('/resume/cover-letter', payload).then((r) => r.data.data),
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/resume/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data.data);
  },
};

// ─── Job source endpoints ─────────────────────────────────────────────────────
export const jobSourcesApi = {
  providers: () => api.get('/job-sources/providers').then((r) => r.data.data),
  list: () => api.get('/job-sources').then((r) => r.data.data),
  create: (data: unknown) => api.post('/job-sources', data).then((r) => r.data.data),
  sync: (id: string) => api.post(`/job-sources/${id}/sync`, undefined, { timeout: 120000 }).then((r) => r.data.data),
  syncAll: () => api.post('/job-sources/sync-all', undefined, { timeout: 180000 }).then((r) => r.data.data),
  remove: (id: string) => api.delete(`/job-sources/${id}`).then((r) => r.data.data),
};

// ─── AI provider endpoints ────────────────────────────────────────────────────
export const aiProvidersApi = {
  presets: () => api.get('/ai-providers/presets').then((r) => r.data.data),
  list: () => api.get('/ai-providers').then((r) => r.data.data),
  status: () => api.get('/ai-providers/status').then((r) => r.data.data),
  create: (data: unknown) => api.post('/ai-providers', data).then((r) => r.data.data),
  update: (id: string, data: unknown) => api.patch(`/ai-providers/${id}`, data).then((r) => r.data.data),
  setDefault: (id: string) => api.post(`/ai-providers/${id}/default`).then((r) => r.data.data),
  test: (id: string) => api.post(`/ai-providers/${id}/test`).then((r) => r.data.data),
  remove: (id: string) => api.delete(`/ai-providers/${id}`).then((r) => r.data.data),
};

// ─── Profile endpoints ────────────────────────────────────────────────────────
export const profileApi = {
  get: async () => {
    const { data } = await api.get('/profile');
    return data?.data ?? data;
  },
  getFull: async () => {
    const { data } = await api.get('/profile/full');
    return data?.data ?? data;
  },
  update: async (updates: any) => {
    const { data } = await api.patch('/profile', updates);
    return data?.data ?? data;
  },
  analyzeCareer: async () => {
    const { data } = await api.post('/profile/analyze-career');
    return data?.data ?? data;
  },
};

// ─── Notifications ────────────────────────────────────────────────────────────
export const notificationsApi = {
  list: () => api.get('/notifications').then((r) => r.data.data),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};
