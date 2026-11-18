import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '@/utils/format';

export function AdminHeader({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0"><h1 className="text-4xl leading-none sm:text-5xl">{title}</h1>{sub && <p className="mt-1.5 text-fg-2">{sub}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, action, children, className, pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cn('panel min-w-0', pad && 'p-5', className)}>
      {(title || action) && <div className={cn('mb-4 flex items-center justify-between gap-3', !pad && 'px-5 pt-5')}>{title && <h2 className="text-2xl leading-none">{title}</h2>}{action}</div>}
      {children}
    </section>
  );
}

/** Stat tile: label, value, optional signed delta vs the previous period. `upIsGood` sets the delta colour. */
export function StatTile({ label, value, delta, hint, hero, upIsGood = true }: { label: string; value: string; delta?: number | null; hint?: string; hero?: boolean; upIsGood?: boolean }) {
  const dir = delta == null || !Number.isFinite(delta) ? null : delta > 0.5 ? 'up' : delta < -0.5 ? 'down' : 'flat';
  const good = dir === 'flat' ? null : (dir === 'up') === upIsGood;
  const Icon = dir === 'up' ? ArrowUpRight : dir === 'down' ? ArrowDownRight : Minus;
  return (
    <div className={cn('panel p-4 sm:p-5', hero && 'sm:col-span-2')}>
      <p className="text-sm font-semibold text-fg-2">{label}</p>
      <p className={cn('mt-1 font-sans font-semibold leading-none text-fg', hero ? 'text-5xl' : 'text-3xl')}>{value}</p>
      {dir && <p className={cn('mt-2 inline-flex items-center gap-1 text-sm font-semibold', good === null ? 'text-fg-3' : good ? 'text-lime' : 'text-red-300')}><Icon size={15} aria-hidden />{delta! > 0 ? '+' : ''}{delta!.toFixed(0)}% <span className="font-normal text-fg-3">{hint ?? 'vs previous period'}</span></p>}
      {!dir && hint && <p className="mt-2 text-sm text-fg-3">{hint}</p>}
    </div>
  );
}

export const pctChange = (now: number, before: number) => (before > 0 ? ((now - before) / before) * 100 : now > 0 ? 100 : 0);

export function Table({ head, children, empty, className }: { head: ReactNode[]; children: ReactNode; empty?: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto', className)}>
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-white/10 text-fg-3"><tr>{head.map((h, i) => <th key={i} scope="col" className="whitespace-nowrap px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/5 [&_td]:px-4 [&_td]:py-3 [&_tr:hover]:bg-white/[.03]">{children}</tbody>
      </table>
      {empty}
    </div>
  );
}

export function FilterChips<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; count?: number }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex gap-1.5 overflow-x-auto no-scrollbar">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={value === o.value}
          className={cn('h-10 shrink-0 rounded-xl px-3.5 font-display text-[15px] font-bold uppercase tracking-wide', value === o.value ? 'bg-grape-600 text-white' : 'border border-white/15 text-fg-2 hover:text-fg')}>
          {o.label}{o.count != null && <span className="ml-1.5 font-sans text-xs font-semibold opacity-80">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function ErrorNote({ message, retry }: { message: string; retry?: () => void }) {
  return <p role="alert" className="panel flex flex-wrap items-center justify-between gap-3 p-5 text-red-200">{message}{retry && <button onClick={retry} className="btn btn-sm btn-outline">Try again</button>}</p>;
}
