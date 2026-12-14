import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SearchX, SlidersHorizontal, X } from 'lucide-react';
import { useCatalog, useCatalogLoading } from '@/hooks/useCatalog';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { queryProducts } from '@/services/repositories/productRepository';
import { useShopParams } from '@/features/products/useShopParams';
import { brands, categories, categoriesIn, departmentOf, departments, getBrand, getCategory, getDepartment } from '@/data/taxonomy';
import { NIC_OPTIONS, PAGE_SIZE, SORT_OPTIONS, type SortValue } from '@/constants/catalog';
import { ProductGrid } from '@/components/product/ProductCard';
import { ModelImage } from '@/components/product/ModelImage';
import { Breadcrumbs, EmptyState, PageHeader, Pagination } from '@/components/ui/Misc';
import { cn, plural } from '@/utils/format';
import type { Department } from '@/types';
import NotFoundPage from './NotFoundPage';

export default function ShopPage({ deals, department }: { deals?: boolean; department?: Department }) {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const cat = slug ? getCategory(slug) : undefined;
  const dept = department ? getDepartment(department) : undefined;
  // On /deals and /shop, ?dept=sweets|vapes narrows the list to one department (the tabs below set it).
  const tabbed = !slug && !department;
  const deptParam = tabbed ? departments.find((d) => d.slug === params.get('dept'))?.slug : undefined;
  const dealsTitle = deptParam === 'sweets' ? 'Sweet offers' : deptParam === 'vapes' ? 'Vape offers' : 'Deals';
  const title = cat?.name ?? dept?.name ?? (deals ? dealsTitle : params.get('q') ? `Results for “${params.get('q')}”` : deptParam ? getDepartment(deptParam)!.name : 'All products');
  useDocumentTitle(title);
  if (slug && !cat) return <NotFoundPage message="That category doesn’t exist." />;
  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, ...(cat ? [{ label: getDepartment(cat.department)?.name ?? 'Shop', to: `/${cat.department}` }] : []), { label: cat?.name ?? title }]} />
      {cat ? (
        <div className="panel-glow mb-6 flex items-center gap-4 p-4 sm:p-6">
          <div className="h-24 w-24 shrink-0 sm:h-32 sm:w-32"><ModelImage spec={cat.model} alt="" bg={false} /></div>
          <div><h1 className="text-4xl leading-none sm:text-5xl">{cat.name}</h1><p className="mt-2 max-w-xl text-fg-2">{cat.description}</p></div>
        </div>
      ) : dept ? (
        <div className="panel-glow mb-6 p-4 sm:p-6">
          <h1 className="text-4xl leading-none sm:text-5xl">{dept.name}</h1>
          <p className="mt-2 max-w-xl text-fg-2">{dept.description}</p>
          <div className="-mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:px-0">
            {categoriesIn(dept.slug).map((c) => (
              <Link key={c.slug} to={`/category/${c.slug}`} className="group flex w-24 shrink-0 flex-col items-center text-center">
                <span className="h-20 w-20 overflow-hidden rounded-full p-2 ring-2 ring-white/10 transition-transform group-hover:scale-105" style={{ background: c.tint ?? '#2a2275' }}><ModelImage spec={c.model} alt="" bg={false} /></span>
                <span className="mt-1.5 text-sm font-semibold">{c.short}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : <PageHeader title={title} sub={deals ? `Reduced prices on ${deptParam === 'sweets' ? 'sweets, snacks and drinks' : deptParam === 'vapes' ? 'kits, pods and e-liquids' : 'sweets, snacks and vapes'} while stock lasts.` : 'All prices include VAT. Free standard delivery over £25.'} />}
      {tabbed && (
        <nav aria-label="Department" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:px-0">
          {[{ slug: undefined, name: deals ? 'All offers' : 'Everything' }, ...departments.slice().reverse()].map((d) => {
            const qs = new URLSearchParams(params);
            ['dept', 'category', 'brand', 'nic', 'page'].forEach((k) => qs.delete(k));
            if (d.slug) qs.set('dept', d.slug);
            const active = deptParam === d.slug;
            return (
              <Link key={d.name} to={`?${qs}`} aria-current={active ? 'page' : undefined}
                className={cn('shrink-0 rounded-full border-2 px-5 py-2 font-display text-lg font-extrabold uppercase tracking-wide transition-colors', active ? 'border-lime bg-lime text-lime-900' : 'border-white/15 text-fg-2 hover:border-white/40 hover:text-fg')}>
                {d.name}
              </Link>
            );
          })}
        </nav>
      )}
      <ShopView key={department ?? deptParam ?? 'all'} fixedCategory={cat?.slug} deals={deals} department={department ?? deptParam ?? cat?.department} />
    </div>
  );
}

function ShopView({ fixedCategory, deals, department }: { fixedCategory?: string; deals?: boolean; department?: Department }) {
  const all = useCatalog();
  const { query, update, clear, activeCount } = useShopParams({ category: fixedCategory, deals, department });
  const result = useMemo(() => queryProducts(all, query), [all, query]);
  const loading = useCatalogLoading();
  const [drawer, setDrawer] = useState(false);
  useEffect(() => { if (!drawer) return; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, [drawer]);

  const scope = all.filter((p) => (!fixedCategory || p.categorySlug === fixedCategory) && (!department || departmentOf(p.categorySlug) === department) && (!deals || p.wasPrice));
  const chips = [
    query.q && { k: 'q', l: `“${query.q}”`, c: () => update({ q: undefined }) },
    ...(!fixedCategory ? query.categories ?? [] : []).map((c) => ({ k: c, l: getCategory(c)?.short ?? c, c: () => update({ category: query.categories!.filter((x) => x !== c) }) })),
    ...(query.brands ?? []).map((b) => ({ k: b, l: getBrand(b)?.name ?? b, c: () => update({ brand: query.brands!.filter((x) => x !== b) }) })),
    ...(query.nic ?? []).map((n) => ({ k: n, l: NIC_OPTIONS.find((o) => o.value === n)?.label ?? n, c: () => update({ nic: query.nic!.filter((x) => x !== n) }) })),
    query.min != null && { k: 'min', l: `From £${query.min}`, c: () => update({ min: undefined }) },
    query.max != null && { k: 'max', l: `Up to £${query.max}`, c: () => update({ max: undefined }) },
    query.inStock && { k: 'stock', l: 'In stock', c: () => update({ stock: undefined }) },
    query.deals && !deals && { k: 'deals', l: 'Deals only', c: () => update({ deals: undefined }) },
  ].filter(Boolean) as { k: string; l: string; c: () => void }[];

  const filters = <Filters fixedCategory={fixedCategory} deals={deals} department={department} scope={scope} query={query} update={update} />;
  return (
    <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
      <aside className="hidden lg:block" aria-label="Filters"><div className="sticky top-[140px] max-h-[calc(100vh-160px)] overflow-y-auto pr-2">{filters}</div></aside>
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <button onClick={() => setDrawer(true)} className="btn btn-md btn-outline lg:hidden"><SlidersHorizontal size={17} />Filters{activeCount > 0 && <span className="rounded-full bg-lime px-1.5 text-xs text-lime-900">{activeCount}</span>}</button>
          <p className="text-fg-2" aria-live="polite"><b className="text-fg">{plural(result.total, 'product')}</b></p>
          <label className="ml-auto flex items-center gap-2 text-sm">
            <span className="hidden text-fg-3 sm:inline">Sort</span>
            <select value={query.sort} onChange={(e) => update({ sort: e.target.value === 'featured' ? undefined : (e.target.value as SortValue) })} className="input h-11 w-auto pr-8 text-sm font-semibold">
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        </div>
        {chips.length > 0 && <div className="mb-4 flex flex-wrap items-center gap-2">{chips.map((c) => <button key={c.k} onClick={c.c} className="chip" aria-label={`Remove filter ${c.l}`}>{c.l}<X size={14} /></button>)}<button onClick={clear} className="text-sm font-semibold text-lime hover:underline">Clear all</button></div>}
        {!loading && result.total === 0
          ? <EmptyState icon={<SearchX size={34} />} title="No products match" body="Try removing a filter or searching for a different flavour." action={<button onClick={clear} className="btn btn-md btn-grape">Clear filters</button>} />
          : <ProductGrid products={result.items} loading={loading} skeletons={PAGE_SIZE} cols="xl:grid-cols-3 2xl:grid-cols-4" />}
        <Pagination page={result.page} pageCount={result.pageCount} onChange={(p) => { update({ page: p }, true); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
      </div>
      {drawer && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-night-950/70" onClick={() => setDrawer(false)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-label="Filters" className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-night-800 pb-[env(safe-area-inset-bottom,0px)] pt-[env(safe-area-inset-top,0px)]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4"><h2 className="text-3xl">Filters</h2><button className="icon-btn" onClick={() => setDrawer(false)} aria-label="Close filters"><X size={20} /></button></div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{filters}</div>
            <div className="grid grid-cols-2 gap-2 border-t border-white/10 p-4"><button onClick={clear} className="btn btn-md btn-outline">Clear all</button><button onClick={() => setDrawer(false)} className="btn btn-md btn-grape">Show {result.total}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

const Check = ({ label, count, checked, onChange }: { label: string; count?: number; checked: boolean; onChange: () => void }) => (
  <label className={cn('flex cursor-pointer items-center gap-2.5 py-1.5 text-[15px]', count === 0 && 'opacity-40')}>
    <input type="checkbox" checked={checked} onChange={onChange} className="h-[18px] w-[18px] accent-lime" />
    <span className="flex-1">{label}</span>{count != null && <span className="text-sm text-fg-3">{count}</span>}
  </label>
); 
const Group = ({ t, children }: { t: string; children: React.ReactNode }) => <fieldset><legend className="mb-2 font-display text-xl font-extrabold uppercase">{t}</legend>{children}</fieldset>;

type SP = ReturnType<typeof useShopParams>;
function Filters({ fixedCategory, deals, department, scope, query, update }: { fixedCategory?: string; deals?: boolean; department?: Department; scope: ReturnType<typeof useCatalog>; query: SP['query']; update: SP['update'] }) {
  const [min, setMin] = useState(query.min?.toString() ?? '');
  const [max, setMax] = useState(query.max?.toString() ?? '');
  const [err, setErr] = useState('');
  useEffect(() => { setMin(query.min?.toString() ?? ''); setMax(query.max?.toString() ?? ''); }, [query.min, query.max]);
  const toggle = (key: 'category' | 'brand' | 'nic', list: string[] = [], v: string) => update({ [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] });
  return (
    <div className="space-y-7">
      {!fixedCategory && departments.filter((d) => !department || d.slug === department).map((d) => (
        <Group key={d.slug} t={department ? 'Category' : d.name}>{categories.filter((c) => c.department === d.slug).map((c) => <Check key={c.slug} label={c.name} count={scope.filter((p) => p.categorySlug === c.slug).length} checked={!!query.categories?.includes(c.slug)} onChange={() => toggle('category', query.categories, c.slug)} />)}</Group>
      ))}
      <Group t="Brand">{brands.filter((b) => scope.some((p) => p.brandId === b.id)).map((b) => <Check key={b.id} label={b.name} count={scope.filter((p) => p.brandId === b.id).length} checked={!!query.brands?.includes(b.id)} onChange={() => toggle('brand', query.brands, b.id)} />)}</Group>
      {department !== 'sweets' && <Group t="Nicotine">{NIC_OPTIONS.map((n) => <Check key={n.value} label={n.label} count={scope.filter((p) => p.nicType === n.value).length} checked={!!query.nic?.includes(n.value)} onChange={() => toggle('nic', query.nic, n.value)} />)}</Group>}
      <Group t="Price">
        <form noValidate className="space-y-2" onSubmit={(e) => {
          e.preventDefault();
          const lo = min === '' ? undefined : Number(min), hi = max === '' ? undefined : Number(max);
          if ((lo != null && (Number.isNaN(lo) || lo < 0)) || (hi != null && (Number.isNaN(hi) || hi < 0))) return setErr('Enter prices as positive numbers.');
          if (lo != null && hi != null && lo > hi) return setErr('Minimum can’t be higher than maximum.');
          setErr(''); update({ min: lo, max: hi });
        }}>
          <div className="flex items-center gap-2">
            <label htmlFor="pmin" className="sr-only">Minimum price</label><input id="pmin" inputMode="decimal" placeholder="£ Min" value={min} onChange={(e) => setMin(e.target.value)} className="input h-11" />
            <span className="text-fg-3">to</span>
            <label htmlFor="pmax" className="sr-only">Maximum price</label><input id="pmax" inputMode="decimal" placeholder="£ Max" value={max} onChange={(e) => setMax(e.target.value)} className="input h-11" />
          </div>
          {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
          <button className="btn btn-sm btn-outline w-full">Apply price</button>
        </form>
      </Group>
      <Group t="Availability">
        <Check label="In stock only" checked={!!query.inStock} onChange={() => update({ stock: !query.inStock })} />
        {!deals && <Check label="Deals only" checked={!!query.deals} onChange={() => update({ deals: !query.deals })} />}
      </Group>
    </div>
  );
}
