import api from './axiosClient';

export const settingsApi = {
  get: () => api.get('/settings'),
  getAdmin: () => api.get('/settings/admin'), // includes private settings (admin only)
  update: (data) => api.put('/settings', data),
};

export const newsletterApi = {
  subscribe: (email, consent) => api.post('/newsletter/subscribe', { email, consent }),
  unsubscribe: (token) => api.post('/newsletter/unsubscribe', { token }),
  getSubscribers: (params) => api.get('/newsletter/subscribers', { params }),
  deleteSubscriber: (id) => api.delete(`/newsletter/subscribers/${id}`),
};

export const pageApi = {
  getAll: () => api.get('/pages'),
  getBySlug: (slug) => api.get(`/pages/${slug}`),
  getAllAdmin: () => api.get('/pages/admin/all'),
  getByIdAdmin: (id) => api.get(`/pages/admin/${id}`),
  create: (data) => api.post('/pages', data),
  update: (id, data) => api.put(`/pages/${id}`, data),
  delete: (id) => api.delete(`/pages/${id}`),
};
