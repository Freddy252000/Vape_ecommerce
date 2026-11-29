import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Minus, Plus, Star } from 'lucide-react';
import type { ReactNode } from 'react';
import { LOW_STOCK_THRESHOLD } from '@/constants/pricing';
import { cn } from '@/utils/format';

export function EmptyState({ icon, title, body, action, page }: { icon: ReactNode; title: string; body: string; action?: ReactNode; page?: boolean }) {
  const H = page ? 'h1' : 'h2';
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-grape-600/25 text-lime ring-1 ring-grape-400/40">{icon}</div>
      <H className="mb-2 text-3xl">{title}</H>
      <p className="mb-6 text-fg-2">{body}</p>
      {action}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('relative overflow-hidden rounded-xl bg-white/5', className)}><div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent" /></div>;
}

/** − qty + stepper. `tone="light"` is for white product cards. */
export function Stepper({ value, max, onChange, size = 'md', tone = 'dark', label = 'Quantity', full, min = 0 }: { value: number; max: number; onChange: (v: number) => void; size?: 'sm' | 'md'; tone?: 'dark' | 'light'; label?: string; full?: boolean; min?: number }) {
  const h = size === 'sm' ? 'h-10' : 'h-12';
  const btn = cn('flex h-full items-center justify-center transition-colors disabled:opacity-30', size === 'sm' ? 'w-10' : 'w-12',
    tone === 'light' ? 'bg-grape-600 text-white hover:bg-grape-500' : 'bg-white/10 text-fg hover:bg-white/20');
  return (
    <div className={cn('items-stretch overflow-hidden rounded-xl', full ? 'flex w-full' : 'inline-flex', h, tone === 'light' ? 'border border-grape-600 bg-white' : 'border border-white/15 bg-night-900')}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Decrease ${label.toLowerCase()}`}><Minus size={18} strokeWidth={2.75} /></button>
      <input type="number" inputMode="numeric" min={min} max={max} value={value} aria-label={label}
        onChange={(e) => { const n = parseInt(e.target.value, 10); if (!Number.isNaN(n)) onChange(Math.max(min, Math.min(max, n))); }}
        onFocus={(e) => e.target.select()}
        className={cn(full ? 'w-0 min-w-[3rem] flex-1' : 'w-12', 'bg-transparent text-center font-display text-xl font-bold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none', tone === 'light' ? 'text-card-ink' : 'text-fg')} />
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Increase ${label.toLowerCase()}`}><Plus size={18} strokeWidth={2.75} /></button>
    </div>
  );
}

/** First, last and the pages around the current one, with gaps marked as null. */
export function pageWindow(page: number, pageCount: number): (number | null)[] {
  const keep = new Set([1, pageCount, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pageCount));
  const out: (number | null)[] = [];
  [...keep].sort((a, b) => a - b).forEach((p, i, arr) => { if (i && p - arr[i - 1] > 1) out.push(null); out.push(p); });
  return out;
}

export function Pagination({ page, pageCount, onChange, className = 'mt-10' }: { page: number; pageCount: number; onChange: (p: number) => void; className?: string }) {
  if (pageCount <= 1) return null;
  return (
    <nav className={cn('flex flex-wrap items-center justify-center gap-1.5', className)} aria-label="Pagination">
      <button className="icon-btn border border-white/15 disabled:opacity-40" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
      {pageWindow(page, pageCount).map((p, i) => p === null ? <span key={`gap${i}`} className="px-1 text-fg-3" aria-hidden>…</span> : (
        <button key={p} onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined} aria-label={`Page ${p}`} className={cn('h-11 min-w-11 rounded-xl px-2 font-display text-lg font-bold', p === page ? 'bg-grape-600 text-white' : 'text-fg-2 hover:bg-white/10')}>{p}</button>
      ))}
      <button className="icon-btn border border-white/15 disabled:opacity-40" disabled={page >= pageCount} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
    </nav>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm text-fg-3">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight size={14} aria-hidden />}
            {it.to ? <Link to={it.to} className="hover:text-fg">{it.label}</Link> : <span className="text-fg-2" aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SectionHeader({ title, sub, action, icon }: { title: string; sub?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="h-section">{title}{icon}</h2>
        {sub && <p className="mt-1 text-fg-2">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      {children}
      <h1 className="text-4xl leading-none sm:text-5xl">{title}</h1>
      {sub && <p className="mt-2 max-w-2xl text-fg-2">{sub}</p>}
    </div>
  );
}

export function Rating({ value, count, light }: { value: number; count?: number; light?: boolean }) {
  if (count === 0 || !value) return <span className={cn('inline-flex items-center gap-1 text-sm', light ? 'text-card-mute' : 'text-fg-3')}><Star size={14} aria-hidden />No reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={`Rated ${value.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ''}`}>
      <Star size={14} className="fill-amber-400 text-amber-400" />
      <b className={light ? 'text-card-ink' : 'text-fg'}>{value.toFixed(1)}</b>
      {count != null && <span className={light ? 'text-card-mute' : 'text-fg-3'}>({count.toLocaleString()})</span>}
    </span>
  );
}

export function StockBadge({ stock, light }: { stock: number; light?: boolean }) {
  if (stock <= 0) return <span className="text-xs font-bold text-red-500">Out of stock</span>;
  if (stock <= LOW_STOCK_THRESHOLD) return <span className="text-xs font-bold text-amber-500">Only {stock} left</span>;
  return <span className={cn('text-xs font-bold', light ? 'text-price' : 'text-lime')}>{stock.toLocaleString()} in stock</span>;
}
