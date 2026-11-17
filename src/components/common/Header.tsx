import { Link, NavLink, useLocation } from 'react-router-dom';
import { Heart, ShoppingCart, User } from 'lucide-react';
import { Logo } from './Logo';
import { SearchBox } from './SearchBox';
import { useCartStore, selectCartCount } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { useUiStore } from '@/store/uiStore';
import { useCurrentCustomer } from '@/store/authStore';
import { cn } from '@/utils/format';

export const NAV = [
  { to: '/shop', label: 'All products' },
  { to: '/category/ready-to-vape', label: 'Ready-to-Vape' },
  { to: '/category/pod-kits', label: 'Pod Kits' },
  { to: '/category/nic-salts', label: 'Nic Salts' },
  { to: '/deals', label: 'Deals' },
  { to: '/wholesale-tiers', label: 'Wholesale tiers' },
];

export const CountBadge = ({ n, bump }: { n: number; bump?: boolean }) => n > 0 ? (
  <span key={bump ? n : undefined} className={cn('absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-grape-500 px-1 text-[11px] font-extrabold text-white ring-2 ring-night-900', bump && 'animate-bump')} aria-hidden>{n > 999 ? '999+' : n}</span>
) : null;

export function Header() {
  const count = useCartStore(selectCartCount);
  const lines = useCartStore((s) => s.items.length);
  const fav = useWishlistStore((s) => s.ids.length);
  const setCartOpen = useUiStore((s) => s.setCartOpen);
  const me = useCurrentCustomer();
  const home = useLocation().pathname === '/';
  return (
    <header className="sticky top-[env(safe-area-inset-top,0px)] z-50 border-b border-white/10 bg-night-900/85 backdrop-blur-lg">
      <div className="container-x flex h-16 items-center gap-4 lg:h-[72px]">
        <div className={cn(home && 'max-md:hidden')}><Logo /></div>
        <SearchBox className="hidden flex-1 md:block lg:max-w-xl" />
        <div className="ml-auto flex items-center gap-1">
          <Link to={me ? '/account' : '/login'} className="icon-btn hidden lg:inline-flex lg:w-auto lg:gap-2 lg:px-3" aria-label={me ? 'My account' : 'Trade sign in'}>
            <User size={21} /><span className="text-sm font-semibold">{me ? me.company.split(' ').slice(0, 2).join(' ') : 'Trade sign in'}</span>
          </Link>
          <Link to="/favourites" className="icon-btn hidden lg:inline-flex" aria-label={`Favourites (${fav})`}><Heart size={21} /><CountBadge n={fav} /></Link>
          <button onClick={() => setCartOpen(true)} className="icon-btn" aria-label={`Cart (${count} ${count === 1 ? 'unit' : 'units'}, ${lines} ${lines === 1 ? 'line' : 'lines'})`}>
            <ShoppingCart size={26} strokeWidth={2.2} /><CountBadge n={lines} bump />
          </button>
        </div>
      </div>
      <div className={cn('container-x md:hidden', home ? 'pointer-events-none relative -mt-16 pb-3 pr-16 pt-2' : 'pb-3')}><SearchBox className="pointer-events-auto" /></div>
      <nav className="hidden border-t border-white/10 lg:block" aria-label="Main">
        <div className="container-x flex h-12 items-center gap-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('rounded-lg px-3 py-1.5 font-display text-[17px] font-bold uppercase tracking-wide transition-colors', isActive ? 'bg-grape-600 text-white' : 'text-fg-2 hover:text-fg')}>{n.label}</NavLink>
          ))}
          <span className="ml-auto font-display text-sm font-bold uppercase tracking-wide text-lime">Free delivery over £150 ex VAT</span>
        </div>
      </nav>
    </header>
  );
}
