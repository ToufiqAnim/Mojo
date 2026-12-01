import api from './axiosClient';

export const orderApi = {
  create: (data) => api.post('/orders', data),
  getMyOrders: (params) => api.get('/orders/my-orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),

  // Admin
  getAll: (params) => api.get('/orders', { params }),
  updateStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
  updateTracking: (id, trackingNumber) =>
    api.put(`/orders/${id}/tracking`, { trackingNumber }),
  getStats: () => api.get('/orders/stats'),
};
