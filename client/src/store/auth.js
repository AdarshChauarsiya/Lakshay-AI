import { create } from 'zustand';
import { api } from '../lib/api';
import { clearApiCache } from '../lib/useApi';

export const useAuth = create((set, get) => ({
  user: null,
  token: localStorage.getItem('lakshya_token'),
  ready: false,

  async bootstrap() {
    if (!get().token) return set({ ready: true });
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, ready: true });
    } catch {
      localStorage.removeItem('lakshya_token');
      set({ user: null, token: null, ready: true });
    }
  },
  async login(email, password) {
    clearApiCache();
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('lakshya_token', data.token);
    set({ user: data.user, token: data.token });
  },
  async register(name, email, password) {
    clearApiCache();
    const { data } = await api.post('/auth/register', { name, email, password });
    localStorage.setItem('lakshya_token', data.token);
    set({ user: data.user, token: data.token });
  },
  setUser: (user) => set({ user }),
  logout() {
    localStorage.removeItem('lakshya_token');
    clearApiCache();
    set({ user: null, token: null });
  },
}));
