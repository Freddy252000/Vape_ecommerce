import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BarChart3, ExternalLink, LogOut, MessageSquareText, Package, Settings, ShieldX, ShoppingBag, TicketPercent, UserCog, UserRound, Users } from 'lucide-react';
import { useStoreSettings } from '@/store/settingsStore';
import { useAuthStore } from '@/store/authStore';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Skeleton } from '@/components/ui/Misc';
import { ScrollToTop } from './StoreLayout';
import { cn } from '@/utils/format';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: BarChart3, end: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/coupons', label: 'Promo codes', icon: TicketPercent },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareText },
  { to: '/admin/staff', label: 'Staff', icon: UserCog },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/account', label: 'My account', icon: UserRound },
];

/** Admin shell. The role is checked here for UX; every /api/admin call is also checked on the server. */
export default function AdminLayout() {
  useDocumentTitle('Admin');
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const logout = useAuthStore((s) => s.logout);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { storeName, logoUrl } = useStoreSettings();
  if (status === 'checking') return <div className="container-x space-y-4 py-10"><Skeleton className="h-12 w-1/3" /><Skeleton className="h-72 w-full" /></div>;
  if (!user) return <Navigate to={`/admin/login?redirect=${encodeURIComponent(pathname)}`} replace />;
  if (user.role !== 'admin') return (
    <div className="container-x flex flex-col items-center py-20 text-center">
      <ShieldX size={44} className="mb-3 text-amber-300" />
      <h1 className="text-4xl">Admin access only</h1>
      <p className="mt-2 max-w-md text-fg-2">You’re signed in as {user.email}, which is a customer account.</p>
      <div className="mt-6 flex gap-3"><Link to="/" className="btn btn-md btn-outline">Back to the shop</Link><button onClick={() => { logout(); navigate('/admin/login'); }} className="btn btn-md btn-grape">Switch account</button></div>
    </div>
  );
  return (
    <div className="flex min-h-full flex-col lg:flex-row">
      <ScrollToTop />
      <a href="#admin-main" className="sr-only z-[100] rounded bg-lime px-4 py-2 text-lime-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <aside className="sticky top-0 z-40 border-b border-white/10 bg-night-950/95 backdrop-blur lg:h-screen lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:block lg:px-5 lg:py-6">
          <Link to="/admin" className="flex items-center gap-2 leading-none" aria-label={`${storeName} admin`}>{logoUrl ? <img src={logoUrl} alt="" className="h-8 max-w-[120px] object-contain" /> : <span className="text-gradient max-w-[140px] truncate font-display text-3xl font-black uppercase italic">{storeName.split(/\s+/)[0]}</span>}<span className="font-display text-sm font-bold uppercase tracking-[.25em] text-fg-2">Admin</span></Link>
          <div className="flex items-center gap-1 lg:hidden">
            <Link to="/" className="icon-btn" aria-label="View shop"><ExternalLink size={19} /></Link>
            <button onClick={() => { logout(); toast.success('Signed out'); navigate('/admin/login'); }} className="icon-btn" aria-label="Sign out"><LogOut size={19} /></button>
          </div>
        </div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-3 pb-2 no-scrollbar lg:max-h-[calc(100vh-15rem)] lg:flex-col lg:overflow-y-auto lg:px-3 lg:pb-0">
          {NAV.map(({ to, label, icon: I, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 font-display text-[16px] font-bold uppercase tracking-wide transition-colors lg:py-2.5', isActive ? 'bg-grape-600 text-white' : 'text-fg-2 hover:bg-white/5 hover:text-fg')}>
              <I size={18} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="absolute inset-x-0 bottom-0 hidden border-t border-white/10 p-4 lg:block">
          <Link to="/admin/account" className="block truncate text-sm font-semibold hover:text-lime">{user.name}</Link>
          <p className="truncate text-xs text-fg-3">{user.email}</p>
          <div className="mt-3 flex gap-2">
            <Link to="/" className="btn btn-sm btn-outline flex-1"><ExternalLink size={14} />Shop</Link>
            <button onClick={() => { logout(); toast.success('Signed out'); navigate('/admin/login'); }} className="btn btn-sm btn-ghost" aria-label="Sign out"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
      <main id="admin-main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"><div className="mx-auto max-w-[1280px]"><Outlet /></div></main>
    </div>
  );
}
