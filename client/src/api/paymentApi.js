import api from './axiosClient';

export const paymentApi = {
  createIntent: (orderId) => api.post('/payments/create-intent', { orderId }),
};
