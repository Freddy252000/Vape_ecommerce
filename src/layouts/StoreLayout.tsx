import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { WarningBar } from '@/components/common/WarningBar';
import { Header } from '@/components/common/Header';
import { Footer } from '@/components/common/Footer';
import { BottomNav } from '@/components/common/BottomNav';
import { AgeGate } from '@/components/common/AgeGate';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { QuickViewModal } from '@/components/product/QuickViewModal';
import { useCurrentCustomer } from '@/store/authStore';
import { useSessionStore } from '@/store/sessionStore';

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const me = useCurrentCustomer();
  const { pathname } = useLocation();
  if (!me) return <Navigate to={`/login?redirect=${encodeURIComponent(pathname)}`} replace />;
  return <>{children}</>;
}

export default function StoreLayout() {
  const ageOk = useSessionStore((st) => st.ageConfirmed);
  // Nothing from the catalogue renders until the visitor confirms they are 18+.
  if (!ageOk) return <AgeGate />;
  return (
    <div className="flex min-h-full flex-col">
      <a href="#main" className="sr-only z-[100] rounded bg-lime px-4 py-2 text-lime-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <ScrollToTop />
      <WarningBar />
      <Header />
      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />
      <BottomNav />
      <CartDrawer />
      <QuickViewModal />
    </div>
  );
}
