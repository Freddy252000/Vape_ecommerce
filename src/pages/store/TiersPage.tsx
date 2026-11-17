import { Link } from 'react-router-dom';
import { TIERS, MIN_ORDER, FREE_SHIPPING_THRESHOLD } from '@/constants/pricing';
import { coupons } from '@/data/coupons';
import { products } from '@/data/catalog';
import { tierUnitPrice } from '@/services/pricing';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Breadcrumbs, PageHeader } from '@/components/ui/Misc';
import { formatMoney } from '@/utils/money';

export default function TiersPage() {
  useDocumentTitle('Wholesale tiers');
  const ex = products[0];
  return (
    <div className="container-x py-6">
      <PageHeader title="Wholesale tiers" sub="The more of a product you order, the less each one costs. Tiers apply per product line and update live in your basket."><Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Wholesale tiers' }]} /></PageHeader>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TIERS.map((t, i) => (
          <div key={t.name} className={i === TIERS.length - 1 ? 'panel-glow p-5' : 'panel p-5'}>
            <p className="font-display text-lg font-bold uppercase tracking-wide text-fg-3">{t.name}</p>
            <p className="font-display text-6xl font-extrabold leading-none text-lime">{t.off ? `−${t.off}%` : 'List'}</p>
            <p className="mt-2 font-semibold">{t.min}{TIERS[i + 1] ? `–${TIERS[i + 1].min - 1}` : '+'} units per line</p>
            <p className="mt-1 text-sm text-fg-2">e.g. {ex.flavour}: {formatMoney(tierUnitPrice(ex.price, t.min))} each</p>
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="panel p-5">
          <h2 className="text-3xl">Order basics</h2>
          <ul className="mt-3 space-y-2 text-fg-2">
            <li>Minimum order: <b className="text-fg">{formatMoney(MIN_ORDER)} ex VAT</b></li>
            <li>Free standard delivery from <b className="text-fg">{formatMoney(FREE_SHIPPING_THRESHOLD)} ex VAT</b></li>
            <li>Prices exclude VAT, added at 20% at checkout</li>
            <li>One trade code per order, stacking with tier discounts</li>
          </ul>
        </div>
        <div className="panel p-5">
          <h2 className="text-3xl">Current trade codes</h2>
          <ul className="mt-3 space-y-2">{coupons.filter((c) => new Date(c.expiresAt) > new Date()).map((c) => <li key={c.code} className="flex items-center justify-between gap-3"><span className="rounded-lg border border-dashed border-lime/60 px-2 py-0.5 font-display text-lg font-bold text-lime">{c.code}</span><span className="text-right text-sm text-fg-2">{c.description}</span></li>)}</ul>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-3"><Link to="/shop" className="btn btn-lg btn-lime">Start an order</Link><Link to="/register" className="btn btn-lg btn-outline">Open a trade account</Link></div>
    </div>
  );
}
