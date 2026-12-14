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
  { to: '/vapes', label: 'Vapes' },
  { to: '/sweets', label: 'Sweets & Snacks' },
  { to: '/category/drinks', label: 'Drinks' },
  { to: '/category/chocolates', label: 'Chocolates' },
  { to: '/category/crisps', label: 'Crisps' },
  { to: '/deals', label: 'Deals' },
];

export const CountBadge = ({ n, bump }: { n: number; bump?: boolean }) => n > 0 ? (
  <span key={bump ? n : undefined} className={cn('absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-grape-500 px-1 text-[11px] font-extrabold text-white ring-2 ring-night-900', bump && 'animate-bump')} aria-hidden>{n > 999 ? '999+' : n}</span>
) : null;

export function Header() {
  const count = useCartStore(selectCartCount);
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
          <Link to={me ? '/account' : '/login'} className="icon-btn hidden lg:inline-flex lg:w-auto lg:gap-2 lg:px-3" aria-label={me ? 'My account' : 'Sign in'}>
            <User size={21} /><span className="text-sm font-semibold">{me ? me.name.split(' ')[0] : 'Sign in'}</span>
          </Link>
          <Link to="/favourites" className="icon-btn hidden lg:inline-flex" aria-label={`Favourites (${fav})`}><Heart size={21} /><CountBadge n={fav} /></Link>
          <button onClick={() => setCartOpen(true)} className="icon-btn" aria-label={`Basket (${count} ${count === 1 ? 'item' : 'items'})`}>
            <ShoppingCart size={26} strokeWidth={2.2} /><CountBadge n={count} bump />
          </button>
        </div>
      </div>
      <div className={cn('container-x md:hidden', home ? 'pointer-events-none relative -mt-16 pb-3 pr-16 pt-2' : 'pb-3')}><SearchBox className="pointer-events-auto" /></div>
      <nav className="border-t border-white/10 lg:hidden" aria-label="Shop categories">
        <div className="container-x flex gap-2 overflow-x-auto py-2 no-scrollbar">
          {NAV.slice(1).map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('shrink-0 rounded-full border px-3.5 py-1.5 font-display text-[15px] font-bold uppercase tracking-wide transition-colors', isActive ? 'border-grape-500 bg-grape-600 text-white' : 'border-white/15 text-fg-2 hover:text-fg', n.to === '/deals' && !isActive && 'border-lime/50 text-lime')}>{n.label}</NavLink>
          ))}
        </div>
      </nav>
      <nav className="hidden border-t border-white/10 lg:block" aria-label="Main">
        <div className="container-x flex h-12 items-center gap-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('rounded-lg px-3 py-1.5 font-display text-[17px] font-bold uppercase tracking-wide transition-colors', isActive ? 'bg-grape-600 text-white' : 'text-fg-2 hover:text-fg')}>{n.label}</NavLink>
          ))}
          <span className="ml-auto font-display text-sm font-bold uppercase tracking-wide text-lime">Free delivery over £25</span>
        </div>
      </nav>
    </header>
  );
}
