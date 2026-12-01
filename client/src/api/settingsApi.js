import api from './axiosClient';

export const settingsApi = {
  get: () => api.get('/settings'),
  update: (data) => api.put('/settings', data),
};

export const newsletterApi = {
  subscribe: (email) => api.post('/newsletter/subscribe', { email }),
  getSubscribers: (params) => api.get('/newsletter/subscribers', { params }),
  deleteSubscriber: (id) => api.delete(`/newsletter/subscribers/${id}`),
};

export const pageApi = {
  getAll: () => api.get('/pages'),
  getBySlug: (slug) => api.get(`/pages/${slug}`),
  getAllAdmin: () => api.get('/pages/admin/all'),
  create: (data) => api.post('/pages', data),
  update: (id, data) => api.put(`/pages/${id}`, data),
  delete: (id) => api.delete(`/pages/${id}`),
};
