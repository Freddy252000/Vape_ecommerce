import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useCatalog } from '@/hooks/useCatalog';
import { searchSuggestions } from '@/services/repositories/productRepository';
import { ModelImage } from '@/components/product/ModelImage';
import { modelLabel } from '@/features/products/modelLabel';
import { formatMoney } from '@/utils/money';
import { cn } from '@/utils/format';
import type { Product } from '@/types';

type Item = { key: string; label: string; sub: string; to: string; product?: Product };

export function SearchBox({ className, onDone }: { className?: string; onDone?: () => void }) {
  const all = useCatalog();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const [q, setQ] = useState(pathname === '/shop' ? params.get('q') ?? '' : '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (pathname === '/shop') setQ(params.get('q') ?? ''); }, [params, pathname]);
  useEffect(() => {
    const d = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', d); return () => document.removeEventListener('mousedown', d);
  }, []);
  const items: Item[] = useMemo(() => {
    const s = searchSuggestions(all, q);
    return [
      ...s.categories.map((c) => ({ key: c.slug, label: c.name, sub: 'Category', to: `/category/${c.slug}` })),
      ...s.brands.map((b) => ({ key: b.id, label: b.name, sub: 'Brand', to: `/shop?brand=${b.id}` })),
      ...s.products.map((p) => ({ key: p.id, label: p.name, sub: `${formatMoney(p.price)} ex VAT`, to: `/product/${p.id}`, product: p })),
    ];
  }, [all, q]);
  const go = (to: string) => { setOpen(false); setActive(-1); navigate(to); onDone?.(); };
  const show = open && q.trim().length >= 2;
  return (
    <div ref={box} className={cn('relative', className)}>
      <form role="search" onSubmit={(e) => { e.preventDefault(); if (active >= 0 && items[active]) go(items[active].to); else go(q.trim() ? `/shop?q=${encodeURIComponent(q.trim())}` : '/shop'); }}>
        <label htmlFor="site-search" className="sr-only">Search flavours, brands and kits</label>
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-3" />
        <input id="site-search" type="search" value={q} autoComplete="off" placeholder="Search flavours, brands, kits…"
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }} onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(items.length - 1, a + 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
            if (e.key === 'Escape') setOpen(false);
          }}
          role="combobox" aria-expanded={show} aria-controls="search-list" aria-autocomplete="list" aria-activedescendant={active >= 0 ? `sg-${active}` : undefined}
          className="h-12 w-full rounded-2xl border border-white/15 bg-night-900/70 pl-11 pr-10 text-[16px] text-fg placeholder:text-fg-3 focus:border-lime focus:outline-none focus:ring-4 focus:ring-lime/15 [&::-webkit-search-cancel-button]:hidden" />
        {q && <button type="button" onClick={() => { setQ(''); setOpen(false); }} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-fg-3 hover:text-fg" aria-label="Clear search"><X size={16} /></button>}
      </form>
      {show && (
        <div id="search-list" role="listbox" className="absolute inset-x-0 top-[calc(100%+8px)] z-50 max-h-[65vh] overflow-y-auto rounded-2xl border border-white/10 bg-night-800 p-2 shadow-card">
          {items.length === 0 ? <p className="px-3 py-4 text-sm text-fg-2">No matches for “{q}”. Try a flavour like “grape” or a brand like “Vaporix”.</p> : items.map((it, i) => (
            <button key={it.key} id={`sg-${i}`} role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(it.to)} className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left', i === active && 'bg-white/10')}>
              <span className="h-11 w-11 shrink-0 rounded-lg bg-white p-0.5">{it.product ? <ModelImage spec={it.product.model} label={modelLabel(it.product)} alt="" bg={false} /> : <Search size={16} className="m-3.5 text-grape-600" />}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{it.label}</span><span className="block text-xs text-fg-3">{it.sub}</span></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
