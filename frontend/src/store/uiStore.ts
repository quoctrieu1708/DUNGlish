import { create } from 'zustand';
import i18n from '../i18n';

interface UiState {
  sidebarOpen: boolean;
  language: string;
  toggleSidebar: () => void;
  setLanguage: (lang: string) => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarOpen: true,
  language: localStorage.getItem('i18nextLng') || 'vi',
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setLanguage: (lang) => {
    i18n.changeLanguage(lang);
    set({ language: lang });
  }
}));
