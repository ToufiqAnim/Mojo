import api from './axiosClient';

export const inquiryApi = {
  create: (data) => api.post('/inquiries', data),

  // Admin
  getMine: (params) => api.get('/inquiries/mine', { params }),
  getNewCount: () => api.get('/inquiries/new-count'),
  getStats: () => api.get('/inquiries/stats'),
  getAll: (params) => api.get('/inquiries', { params }),
  update: (id, data) => api.put(`/inquiries/${id}`, data),
  // What moving the inquiry to `status` would do to the stock (nothing is changed)
  getStockPreview: (id, status) => api.get(`/inquiries/${id}/stock-preview`, { params: { status } }),
  delete: (id) => api.delete(`/inquiries/${id}`),
};
