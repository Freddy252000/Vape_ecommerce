import { Link } from 'react-router-dom';
import { Heart, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useWishlistStore } from '@/store/wishlistStore';
import { useCartStore } from '@/store/cartStore';
import { confirm } from '@/store/confirmStore';
import { useProductsByIds } from '@/hooks/useCatalog';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ProductGrid } from '@/components/product/ProductCard';
import { Breadcrumbs, EmptyState, PageHeader } from '@/components/ui/Misc';
import { plural } from '@/utils/format';

export default function FavouritesPage() {
  useDocumentTitle('Favourites');
  const ids = useWishlistStore((s) => s.ids);
  const clear = useWishlistStore((s) => s.clear);
  const add = useCartStore((s) => s.add);
  const items = useProductsByIds(ids);
  if (!items.length) return <div className="container-x py-8"><EmptyState page icon={<Heart size={34} />} title="No favourites yet" body="Tap the heart on any product to build a quick reorder list." action={<Link to="/shop" className="btn btn-md btn-grape">Browse products</Link>} /></div>;
  const inStock = items.filter((p) => p.stock > 0);
  return (
    <div className="container-x py-6">
      <PageHeader title="Favourites" sub={`${plural(items.length, 'product')} saved for quick reordering`}><Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Favourites' }]} /></PageHeader>
      <div className="mb-5 flex flex-wrap gap-2">
        <button disabled={!inStock.length} onClick={() => { const n = inStock.filter((p) => add(p.id, 10, p.stock).status !== 'out_of_stock').length; toast.success(`Added 10 of each (${plural(n, 'product')}) to your order`); }} className="btn btn-md btn-grape"><ShoppingCart size={18} />Add 10 of each to order</button>
        <button onClick={async () => { if (await confirm({ title: 'Clear favourites?', body: `${plural(items.length, 'product')} will be removed from this list.`, confirmLabel: 'Clear', tone: 'danger' })) { clear(); toast.success('Favourites cleared'); } }} className="btn btn-md btn-ghost">Clear list</button>
      </div>
      <ProductGrid products={items} />
    </div>
  );
}
