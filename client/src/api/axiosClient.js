import axios from 'axios';
import { useAuthStore } from '@/stores/authStore';
import toast from 'react-hot-toast';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor — handle auth errors globally
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.error?.message ||
      error.message ||
      'Something went wrong';

    const isSessionProbe = error.config?.url?.includes('/auth/me');
    if (error.response?.status === 401 && !isSessionProbe) {
      useAuthStore.getState().logout();
      if (!window.location.pathname.includes('/login')) {
        toast.error('Session expired. Please log in again.');
      }
    }

    return Promise.reject({ message, status: error.response?.status });
  }
);

export default axiosClient;
