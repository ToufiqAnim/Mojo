import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '@/api/authApi';
import { useInquiryStore } from '@/stores/inquiryStore';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      loading: false,
      initialized: false, // true once the first /auth/me check has finished

      setAuth: (user) =>
        set({
          user,
          isAuthenticated: true,
          loading: false,
        }),

      login: async (credentials) => {
        set({ loading: true });
        try {
          const res = await authApi.login(credentials);
          useInquiryStore.getState().switchUser(res.data.user._id);
          set({
            user: res.data.user,
            isAuthenticated: true,
            loading: false,
          });
          return res;
        } catch (err) {
          set({ loading: false });
          throw err;
        }
      },

      register: async (data) => {
        set({ loading: true });
        try {
          const res = await authApi.register(data);
          useInquiryStore.getState().switchUser(res.data.user._id);
          set({
            user: res.data.user,
            isAuthenticated: true,
            loading: false,
          });
          return res;
        } catch (err) {
          set({ loading: false });
          throw err;
        }
      },

      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          // Continue logout even if API call fails
        }
        // Hide this user's inquiry list (it is kept and comes back when they log in again)
        useInquiryStore.getState().switchUser('guest');
        set({
          user: null,
          isAuthenticated: false,
          loading: false,
        });
      },

      fetchUser: async () => {
        // Always ask the server: the session may live only in the httpOnly cookie (e.g. Google login)
        set({ loading: true });
        try {
          const res = await authApi.getMe();
          useInquiryStore.getState().switchUser(res.data.user._id);
          set({ user: res.data.user, isAuthenticated: true, loading: false, initialized: true });
        } catch {
          set({ user: null, isAuthenticated: false, loading: false, initialized: true });
        }
      },

      updateUser: (userData) =>
        set((state) => ({
          user: { ...state.user, ...userData },
        })),

      isAdmin: () => get().user?.role === 'admin',
    }),
    {
      name: 'mojo-auth',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
