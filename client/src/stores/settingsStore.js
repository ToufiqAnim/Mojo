import { create } from 'zustand';
import { settingsApi } from '@/api/settingsApi';
import { readCache, writeCache } from '@/utils/localCache';

// Start from the copy saved on the last visit (public data only), then refresh it from the server.
const saved = readCache('settings');

export const useSettingsStore = create((set) => ({
  settings: saved,
  loading: !saved,

  fetchSettings: async () => {
    try {
      const res = await settingsApi.get();
      set({ settings: res.data.settings, loading: false });
    } catch {
      set({ loading: false });
    }
  },
}));

// Keep the saved copy in step with every change (a fresh fetch, or the admin saving new settings)
useSettingsStore.subscribe((state, previous) => {
  if (state.settings !== previous.settings) writeCache('settings', state.settings);
});
