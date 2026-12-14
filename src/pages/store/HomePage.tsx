import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BadgePercent, ChevronRight, ShieldCheck, Sparkles, Truck, Zap, Layers3 } from 'lucide-react';
import { useCatalog, useCatalogLoading } from '@/hooks/useCatalog';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { categoryCounts, sortProducts } from '@/services/repositories/productRepository';
import { dealPercent } from '@/services/pricing';
import { brands, categories } from '@/data/taxonomy';
import { FREE_SHIPPING_THRESHOLD } from '@/constants/pricing';
import { formatMoney } from '@/utils/money';
import { Logo } from '@/components/common/Logo';
import { useStoreSettings } from '@/store/settingsStore';
import { Mascot3D } from '@/components/common/Mascot3D';
import { ModelImage } from '@/components/product/ModelImage';
import { ProductGrid } from '@/components/product/ProductCard';
import { SectionHeader } from '@/components/ui/Misc';

export default function HomePage() {
  useDocumentTitle('');
  const all = useCatalog();
  const loading = useCatalogLoading();
  const counts = useMemo(() => categoryCounts(all), [all]);
  const featured = useMemo(() => all.filter((p) => p.tags.length).slice(0, 8), [all]);
  const best = useMemo(() => sortProducts(all, 'best-selling').slice(0, 4), [all]);
  const fresh = useMemo(() => sortProducts(all, 'newest').slice(0, 4), [all]);
  const deals = useMemo(() => all.filter((p) => dealPercent(p) > 0 && p.stock > 0).slice(0, 4), [all]);
  const { tagline } = useStoreSettings();
  const viewAll = (to: string) => <Link to={to} className="flex shrink-0 items-center gap-0.5 whitespace-nowrap font-display text-lg font-bold uppercase tracking-wide text-cyan-300 hover:text-cyan-200">View all<ChevronRight size={18} /></Link>;

  return (
    <div className="container-x pt-4">
      {/* Hero */}
      <section className="relative overflow-x-clip pb-2 lg:pt-6">
        <div className="flex items-center gap-2 sm:grid sm:grid-cols-[1.1fr_1fr] sm:items-center">
          <div className="relative z-10 min-w-0 flex-1 animate-rise">
            <Logo size="lg" />
            {tagline && <p className="mt-3 hidden font-display text-lg font-bold uppercase tracking-wide sm:block">{tagline}</p>}
            <p className="mt-4 hidden max-w-md text-lg text-fg-2 sm:block">Ready-to-vape kits, prefilled pods, pod kits, nic salts, shortfills and coils. Free UK delivery over £25, next-day if you order by 3 pm.</p>
          </div>
          <div className="h-32 w-36 shrink-0 sm:h-[340px] sm:w-full lg:h-[400px]"><Mascot3D className="h-full w-full" /></div>
        </div>
        {tagline && <p className="mt-2 font-display text-[15px] font-bold uppercase tracking-wide sm:hidden">{tagline}</p>}
      </section>

      <Link to="/deals" className="panel-glow mt-4 flex flex-col gap-3 p-4 transition-transform hover:-translate-y-0.5 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="font-display text-[28px] font-extrabold uppercase leading-none sm:text-4xl">This week’s deals</p>
          <p className="mt-1 font-display text-lg font-bold uppercase tracking-wide text-fg-2">Up to 20% off kits, pods & liquids</p>
        </div>
        <span className="btn btn-lg btn-lime h-auto min-h-[52px] w-full whitespace-normal py-2 text-[17px] sm:w-auto sm:text-[19px]"><Zap size={20} fill="currentColor" />Shop the deals</span>
      </Link>

      <section className="mt-8" aria-labelledby="cat-h">
        <SectionHeader title="Shop by category" icon={<Sparkles className="text-amber-300" size={24} />} action={viewAll('/shop')} />
        <h2 id="cat-h" className="sr-only">Shop by category</h2>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
          {categories.map((c) => (
            <Link key={c.slug} to={`/category/${c.slug}`} className="group flex w-[42%] shrink-0 snap-start flex-col items-center rounded-2xl border border-grape-400/40 bg-gradient-to-b from-grape-600/80 to-night-700 p-3 text-center shadow-glow transition-transform hover:-translate-y-1 sm:w-auto">
              <div className="h-24 w-24 transition-transform duration-300 group-hover:scale-110 sm:h-28 sm:w-28"><ModelImage spec={c.model} alt="" bg={false} /></div>
              <span className="mt-1 font-display text-xl font-extrabold uppercase leading-none">{c.short}</span>
              <span className="mt-1 text-sm text-fg-2">{c.tagline}</span>
              <span className="mt-0.5 text-xs text-fg-3">{counts[c.slug]} products</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <SectionHeader title="Featured products" action={viewAll('/shop')} />
        <ProductGrid products={featured} loading={loading} />
      </section>

      <Link to="/register" className="mt-8 flex flex-col gap-4 overflow-hidden rounded-2xl border border-grape-400/40 bg-gradient-to-r from-blue-700/70 via-grape-700/70 to-grape-600/60 p-4 shadow-glow sm:flex-row sm:items-center sm:p-5">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-night-900 ring-2 ring-cyan-400/60"><BadgePercent size={30} className="text-lime" /></span>
        <div className="flex-1">
          <p className="font-display text-3xl font-extrabold uppercase leading-none">Create your account</p>
          <p className="mt-1 text-fg-2">Save your addresses, track orders and check out faster. Free delivery over {formatMoney(FREE_SHIPPING_THRESHOLD)}.</p>
        </div>
        <span className="btn btn-lg btn-lime h-auto min-h-[52px] self-start whitespace-normal py-2 text-left sm:self-auto">Create an account<ChevronRight size={20} /></span>
      </Link>

      <section className="mt-10"><SectionHeader title="Best sellers" sub="What everyone’s buying right now" action={viewAll('/shop?sort=best-selling')} /><ProductGrid products={best} loading={loading} skeletons={4} /></section>
      {deals.length > 0 && <section className="mt-10"><SectionHeader title="This week’s deals" sub="Reduced prices while stock lasts" action={viewAll('/deals')} /><ProductGrid products={deals} loading={loading} skeletons={4} /></section>}
      <section className="mt-10"><SectionHeader title="New arrivals" sub="Fresh flavours and kits" action={viewAll('/shop?sort=newest')} /><ProductGrid products={fresh} loading={loading} skeletons={4} /></section>

      <section className="mt-12 grid gap-3 sm:grid-cols-3" aria-label="Why shop with us">
        {[
          { i: Truck, t: 'Next-day delivery', b: 'Order by 3 pm. ID-checked on the doorstep.' },
          { i: ShieldCheck, t: 'Compliant stock only', b: 'TPD-compliant, MHRA-notified. No single-use disposables.' },
          { i: Layers3, t: 'Rotate in 3D', b: 'Inspect every product from every angle before you buy.' },
        ].map(({ i: I, t, b }) => <div key={t} className="panel p-5"><I className="text-lime" size={26} /><p className="mt-3 font-display text-2xl font-extrabold uppercase leading-none">{t}</p><p className="mt-1.5 text-fg-2">{b}</p></div>)}
      </section>

      <section className="mt-12" aria-labelledby="br-h">
        <h2 id="br-h" className="h-section mb-4">Shop by brand</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {brands.map((b) => <Link key={b.id} to={`/shop?brand=${b.id}`} className="panel px-4 py-5 text-center hover:border-grape-400/60"><span className="block font-display text-2xl font-black italic uppercase">{b.name}</span><span className="text-xs text-fg-3">{b.tagline}</span></Link>)}
        </div>
      </section>
    </div>
  );
}
