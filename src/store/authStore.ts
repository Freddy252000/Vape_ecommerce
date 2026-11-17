import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/services/storage/storage';
import { seedCustomers } from '@/data/customers';
import { mockHash } from '@/utils/hash';
import { uid } from '@/utils/id';
import type { Address, Customer, PublicCustomer } from '@/types';

type Result = { ok: true } | { ok: false; error: string };
interface RegisterInput { name: string; email: string; phone: string; company: string; vatNumber?: string; password: string }

interface AuthState {
  customers: Customer[];
  sessionId: string | null;
  login: (email: string, password: string) => Result;
  register: (d: RegisterInput) => Result;
  logout: () => void;
  updateProfile: (d: { name: string; email: string; phone: string; company: string; vatNumber?: string }) => Result;
  changePassword: (current: string, next: string) => Result;
  saveAddress: (a: Omit<Address, 'id'> & { id?: string }) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const useAuthStore = create<AuthState>()(persist((set, get) => {
  const me = () => get().customers.find((c) => c.id === get().sessionId);
  const patch = (fn: (c: Customer) => Customer) => set((s) => ({ customers: s.customers.map((c) => (c.id === s.sessionId ? fn(c) : c)) }));
  return {
    customers: seedCustomers,
    sessionId: null,
    login: (email, password) => {
      const c = get().customers.find((x) => same(x.email, email));
      if (!c || c.passwordHash !== mockHash(password)) return { ok: false, error: 'Email or password is incorrect.' };
      set({ sessionId: c.id });
      return { ok: true };
    },
    register: (d) => {
      if (get().customers.some((c) => same(c.email, d.email))) return { ok: false, error: 'A trade account with this email already exists. Sign in instead.' };
      const c: Customer = { id: uid('c'), name: d.name.trim(), email: d.email.trim().toLowerCase(), phone: d.phone.trim(), company: d.company.trim(), vatNumber: d.vatNumber?.trim() || undefined, passwordHash: mockHash(d.password), createdAt: new Date().toISOString(), addresses: [] };
      set((s) => ({ customers: [...s.customers, c], sessionId: c.id }));
      return { ok: true };
    },
    logout: () => set({ sessionId: null }),
    updateProfile: (d) => {
      const m = me();
      if (!m) return { ok: false, error: 'Sign in to update your details.' };
      if (get().customers.some((c) => c.id !== m.id && same(c.email, d.email))) return { ok: false, error: 'Another account already uses this email.' };
      patch((c) => ({ ...c, name: d.name.trim(), email: d.email.trim().toLowerCase(), phone: d.phone.trim(), company: d.company.trim(), vatNumber: d.vatNumber?.trim() || undefined }));
      return { ok: true };
    },
    changePassword: (cur, next) => {
      const m = me();
      if (!m || m.passwordHash !== mockHash(cur)) return { ok: false, error: 'Current password is incorrect.' };
      patch((c) => ({ ...c, passwordHash: mockHash(next) }));
      return { ok: true };
    },
    saveAddress: (input) => patch((c) => {
      const id = input.id ?? uid('a');
      const isDefault = input.isDefault || c.addresses.length === 0 || (c.addresses.length === 1 && c.addresses[0].id === id);
      const next: Address = { ...input, id, isDefault };
      let addresses = c.addresses.some((a) => a.id === id) ? c.addresses.map((a) => (a.id === id ? next : a)) : [...c.addresses, next];
      if (isDefault) addresses = addresses.map((a) => ({ ...a, isDefault: a.id === id }));
      return { ...c, addresses };
    }),
    deleteAddress: (id) => patch((c) => {
      const rest = c.addresses.filter((a) => a.id !== id);
      if (rest.length && !rest.some((a) => a.isDefault)) rest[0] = { ...rest[0], isDefault: true };
      return { ...c, addresses: rest };
    }),
    setDefaultAddress: (id) => patch((c) => ({ ...c, addresses: c.addresses.map((a) => ({ ...a, isDefault: a.id === id })) })),
  };
}, { name: 'auth', storage: persistStorage }));

export function useCurrentCustomer(): PublicCustomer | null {
  const c = useAuthStore((s) => s.customers.find((x) => x.id === s.sessionId));
  if (!c) return null;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash: _p, ...rest } = c;
  return rest;
}
