import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EyeOff, Plus, Search } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { grossMarginPercent } from '@/services/pricing';
import { LOW_STOCK_THRESHOLD } from '@/constants/pricing';
import { AdminHeader, Card, ErrorNote, FilterChips, Table } from '@/components/admin/AdminUi';
import { ModelImage } from '@/components/product/ModelImage';
import { Skeleton } from '@/components/ui/Misc';
import { formatMoney } from '@/utils/money';
import { cn } from '@/utils/format';
import type { Brand, Category, Product } from '@/types';

type Row = Product & { units30d: number };
type Resp = { products: Row[]; categories: Category[]; brands: Brand[] };
type StockFilter = 'all' | 'low' | 'out' | 'hidden';

export default function ProductsAdminPage() {
  const [params, setParams] = useSearchParams();
  const { data, loading, error, reload } = useApi<Resp>('/admin/products');
  const [q, setQ] = useState('');
  const cat = params.get('category') ?? 'all';
  const stock = (params.get('stock') ?? 'all') as StockFilter;
  const set = (k: string, v: string) => setParams((prev) => { const n = new URLSearchParams(prev); if (v === 'all') n.delete(k); else n.set(k, v); return n; });

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data?.products ?? []).filter((p) =>
      (cat === 'all' || p.categorySlug === cat)
      && (stock === 'all' || (stock === 'low' && p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD) || (stock === 'out' && p.stock === 0) || (stock === 'hidden' && !p.active))
      && (!t || `${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(t)));
  }, [data, q, cat, stock]);
  const counts = useMemo(() => {
    const ps = data?.products ?? [];
    return { low: ps.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD).length, out: ps.filter((p) => p.stock === 0).length, hidden: ps.filter((p) => !p.active).length };
  }, [data]);
  const stockValue = (data?.products ?? []).reduce((s, p) => s + (p.cost ?? 0) * p.stock, 0);

  return (
    <>
      <AdminHeader title="Products" sub={data ? `${data.products.length} products · stock at cost ${formatMoney(stockValue)} ex VAT` : ' '}>
        <Link to="/admin/products/new" className="btn btn-md btn-lime"><Plus size={18} />New product</Link>
      </AdminHeader>
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative xl:w-72"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-3" /><label htmlFor="pq" className="sr-only">Search products</label><input id="pq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, SKU or barcode" className="input h-10 pl-10" /></div>
        <FilterChips label="Stock" value={stock} onChange={(v) => set('stock', v)} options={[{ value: 'all', label: 'All' }, { value: 'low', label: 'Low stock', count: counts.low }, { value: 'out', label: 'Sold out', count: counts.out }, { value: 'hidden', label: 'Hidden', count: counts.hidden }]} />
        <label htmlFor="pc" className="sr-only">Category</label>
        <select id="pc" value={cat} onChange={(e) => set('category', e.target.value)} className="input h-10 xl:w-52"><option value="all">All categories</option>{data?.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
      </div>
      {error ? <ErrorNote message={error} retry={reload} /> : (
        <Card pad={false}>
          {loading && !data ? <div className="space-y-2 p-5">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div> : (
            <Table head={['Product', 'SKU', 'Price', 'Cost', 'Margin', 'Stock', 'Sold (30d)']} empty={rows.length === 0 && <p className="p-5 text-fg-3">No products match.</p>}>
              {rows.map((p) => {
                const m = grossMarginPercent(p);
                return (
                  <tr key={p.id} className={cn(!p.active && 'opacity-60')}>
                    <td>
                      <Link to={`/admin/products/${p.id}`} className="flex items-center gap-3 hover:text-lime">
                        <span className="h-11 w-11 shrink-0 rounded-lg bg-white p-0.5"><ModelImage spec={p.model} alt="" bg={false} /></span>
                        <span className="min-w-0"><span className="line-clamp-1 font-semibold">{p.name}</span><span className="flex items-center gap-1 text-xs text-fg-3">{data?.categories.find((c) => c.slug === p.categorySlug)?.short}{!p.active && <><EyeOff size={12} />hidden</>}</span></span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap text-fg-2">{p.sku}</td>
                    <td className="tabular-nums font-semibold">{formatMoney(p.price)}{p.wasPrice && <span className="ml-1 text-xs font-normal text-fg-3 line-through">{formatMoney(p.wasPrice)}</span>}</td>
                    <td className="tabular-nums text-fg-2">{formatMoney(p.cost ?? 0)}</td>
                    <td className={cn('tabular-nums font-semibold', m < 25 ? 'text-amber-300' : 'text-fg')}>{m}%</td>
                    <td className={cn('tabular-nums font-semibold', p.stock === 0 ? 'text-red-300' : p.stock <= LOW_STOCK_THRESHOLD ? 'text-amber-300' : '')}>{p.stock === 0 ? 'Sold out' : p.stock.toLocaleString()}</td>
                    <td className="tabular-nums">{p.units30d}</td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Card>
      )}
    </>
  );
}
