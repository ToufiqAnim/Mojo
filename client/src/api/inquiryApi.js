import api from './axiosClient';

export const inquiryApi = {
  create: (data) => api.post('/inquiries', data),

  // Admin
  getStats: () => api.get('/inquiries/stats'),
  getAll: (params) => api.get('/inquiries', { params }),
  update: (id, data) => api.put(`/inquiries/${id}`, data),
  delete: (id) => api.delete(`/inquiries/${id}`),
};
