import { create } from 'zustand';

export interface ConfirmOptions { title: string; body?: string; confirmLabel?: string; cancelLabel?: string; tone?: 'danger' | 'default' }

interface ConfirmState {
  request: (ConfirmOptions & { resolve: (ok: boolean) => void }) | null;
  ask: (opts: ConfirmOptions) => Promise<boolean>;
  settle: (ok: boolean) => void;
}

export const useConfirmStore = create<ConfirmState>((set, get) => ({
  request: null,
  ask: (opts) => new Promise<boolean>((resolve) => set({ request: { ...opts, resolve } })),
  settle: (ok) => { get().request?.resolve(ok); set({ request: null }); },
}));

/** `const ok = await confirm({ title: 'Remove item?' })` */
export const confirm = (opts: ConfirmOptions) => useConfirmStore.getState().ask(opts);
