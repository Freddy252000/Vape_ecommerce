import { Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useWishlistStore } from '@/store/wishlistStore';
import { cn } from '@/utils/format';
import type { Product } from '@/types';

export function FavouriteButton({ product, className, withLabel }: { product: Product; className?: string; withLabel?: boolean }) {
  const saved = useWishlistStore((s) => s.ids.includes(product.id));
  const toggle = useWishlistStore((s) => s.toggle);
  const onClick = () => { const now = toggle(product.id); toast.success(now ? 'Saved to favourites' : 'Removed from favourites', { id: `fav-${product.id}` }); };
  if (withLabel) return (
    <button type="button" onClick={onClick} aria-pressed={saved} className={cn('btn btn-md btn-outline', className)}>
      <Heart size={18} className={saved ? 'fill-pink-500 text-pink-500' : ''} />{saved ? 'Saved' : 'Favourite'}
    </button>
  );
  return (
    <button type="button" onClick={onClick} aria-pressed={saved} aria-label={saved ? `Remove ${product.name} from favourites` : `Save ${product.name} to favourites`}
      className={cn('flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-md ring-1 ring-card-line transition-transform hover:scale-110', className)}>
      <Heart size={17} className={saved ? 'fill-pink-500 text-pink-500' : 'text-card-ink'} />
    </button>
  );
}
