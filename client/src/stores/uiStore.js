import { create } from 'zustand';

export const useUIStore = create((set) => ({
  mobileMenuOpen: false,
  searchOpen: false,
  modalOpen: null,
  modalData: null,

  toggleMobileMenu: () =>
    set((state) => ({ mobileMenuOpen: !state.mobileMenuOpen })),
  closeMobileMenu: () => set({ mobileMenuOpen: false }),

  toggleSearch: () =>
    set((state) => ({ searchOpen: !state.searchOpen })),
  closeSearch: () => set({ searchOpen: false }),

  openModal: (name, data = null) => set({ modalOpen: name, modalData: data }),
  closeModal: () => set({ modalOpen: null, modalData: null }),
}));
