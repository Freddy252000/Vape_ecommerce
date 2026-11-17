import { NavLink } from 'react-router-dom';
import { Heart, Home, Package, Tag, User } from 'lucide-react';
import { useWishlistStore } from '@/store/wishlistStore';
import { CountBadge } from './Header';
import { cn } from '@/utils/format';

const items = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/deals', label: 'Deals', icon: Tag },
  { to: '/orders', label: 'Orders', icon: Package },
  { to: '/favourites', label: 'Favourites', icon: Heart },
  { to: '/account', label: 'Account', icon: User },
];

/** App-style tab bar for phones and tablets, as in the reference design. */
export function BottomNav() {
  const fav = useWishlistStore((s) => s.ids.length);
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-night-950/90 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-lg lg:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-2 py-2">
        {items.map(({ to, label, icon: I, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={({ isActive }) => cn('relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 font-display text-[12px] font-bold uppercase tracking-wide transition-colors', isActive ? 'bg-gradient-to-b from-grape-500 to-grape-700 text-white shadow-glow' : 'text-fg-2 hover:text-fg')}>
              <span className="relative"><I size={22} />{to === '/favourites' && <CountBadge n={fav} />}</span>{label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
