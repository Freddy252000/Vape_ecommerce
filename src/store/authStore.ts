import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/services/storage/storage';
import { api, setAuthToken, setUnauthorizedHandler } from '@/services/api/client';
import type { Address, Customer } from '@/types';

interface RegisterInput { name: string; email: string; phone: string; dateOfBirth: string; password: string; marketing?: boolean }
type AuthResponse = { token: string; user: Customer };
type UserResponse = { user: Customer };

interface AuthState {
  token: string | null;
  user: Customer | null;
  /** 'checking' while a saved token is being verified with the server on page load. */
  status: 'checking' | 'ready';
  init: () => Promise<void>;
  login: (email: string, password: string) => Promise<Customer>;
  register: (d: RegisterInput) => Promise<Customer>;
  logout: () => void;
  updateProfile: (d: { name: string; email: string; phone: string; marketing: boolean }) => Promise<void>;
  changePassword: (current: string, next: string, confirm: string) => Promise<void>;
  saveAddress: (a: Omit<Address, 'id'> & { id?: string }) => Promise<void>;
  deleteAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(persist((set, get) => {
  const signedIn = ({ token, user }: AuthResponse) => { setAuthToken(token); set({ token, user, status: 'ready' }); return user; };
  const setUser = ({ user }: UserResponse) => set({ user });
  return {
    token: null,
    user: null,
    status: 'checking',
    init: async () => {
      const { token } = get();
      if (!token) return set({ status: 'ready' });
      setAuthToken(token);
      try { setUser(await api.get<UserResponse>('/auth/me')); } catch { /* 401 clears the session via the handler below */ }
      set({ status: 'ready' });
    },
    login: async (email, password) => signedIn(await api.post<AuthResponse>('/auth/login', { email, password })),
    register: async (d) => signedIn(await api.post<AuthResponse>('/auth/register', d)),
    logout: () => { setAuthToken(null); set({ token: null, user: null, status: 'ready' }); },
    updateProfile: async (d) => setUser(await api.patch<UserResponse>('/account', d)),
    changePassword: async (current, next, confirm) => { await api.post('/account/password', { current, next, confirm }); },
    saveAddress: async ({ id, ...a }) => setUser(id ? await api.put<UserResponse>(`/account/addresses/${id}`, a) : await api.post<UserResponse>('/account/addresses', a)),
    deleteAddress: async (id) => setUser(await api.delete<UserResponse>(`/account/addresses/${id}`)),
    setDefaultAddress: async (id) => setUser(await api.post<UserResponse>(`/account/addresses/${id}/default`)),
  };
}, {
  name: 'auth',
  storage: persistStorage,
  version: 2, // v1 held the old browser-only accounts; drop them.
  migrate: () => ({ token: null }) as unknown as AuthState,
  partialize: (s) => ({ token: s.token }) as AuthState,
}));

setUnauthorizedHandler(() => useAuthStore.getState().logout());

export const useCurrentCustomer = () => useAuthStore((s) => s.user);
export const useIsAdmin = () => useAuthStore((s) => s.user?.role === 'admin');
