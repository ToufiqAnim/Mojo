import api from './axiosClient';

export const productApi = {
  getProducts: (params) => api.get('/products', { params }),
  getFeatured: (limit = 8) => api.get('/products/featured', { params: { limit } }),
  // The home page grid in one request (featured first, then newest, photos before no-photo products)
  getHomeSelection: (limit = 8) => api.get('/products/home-selection', { params: { limit } }),
  getBySlug: (slug) => api.get(`/products/${slug}`),
  getRelated: (id, limit = 4) => api.get(`/products/${id}/related`, { params: { limit } }),

  // Admin
  getByIdAdmin: (id) => api.get(`/products/admin/${id}`),
  getAllAdmin: (params) => api.get('/products/admin/all', { params }),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
  deleteImage: (id, imageId) => api.delete(`/products/${id}/images/${imageId}`),
  uploadImages: (id, formData) =>
    api.post(`/products/${id}/images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};
