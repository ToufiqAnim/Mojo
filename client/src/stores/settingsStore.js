import { create } from 'zustand';
import { settingsApi } from '@/api/settingsApi';

export const useSettingsStore = create((set) => ({
  settings: null,
  loading: true,

  fetchSettings: async () => {
    try {
      const res = await settingsApi.get();
      set({ settings: res.data.settings, loading: false });
    } catch {
      set({ loading: false });
    }
  },
}));
