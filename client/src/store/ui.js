import { create } from 'zustand';

export const useUI = create((set) => ({
  sidebarOpen: false,
  setSidebar: (sidebarOpen) => set({ sidebarOpen }),
}));
