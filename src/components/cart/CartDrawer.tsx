import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingCart, X } from 'lucide-react';
import { useUiStore } from '@/store/uiStore';
import { useCartSummary } from '@/features/cart/useCartSummary';
import { CartLine, OrderMeters } from './CartBits';
import { formatMoney } from '@/utils/money';
import { plural } from '@/utils/format';

export function CartDrawer() {
  const open = useUiStore((s) => s.cartOpen);
  const setOpen = useUiStore((s) => s.setCartOpen);
  const { lines, totals, count } = useCartSummary();
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname, setOpen]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, setOpen]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-night-950/70" onClick={() => setOpen(false)} aria-hidden />
      <aside role="dialog" aria-modal="true" aria-label="Your order" className="absolute inset-y-0 right-0 flex w-full max-w-md animate-slidein flex-col border-l border-white/10 bg-night-800 pb-[env(safe-area-inset-bottom,0px)] pt-[env(safe-area-inset-top,0px)]">
        <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <h2 className="text-3xl">Your order <span className="font-sans text-base font-medium normal-case text-fg-3">({plural(count, 'unit')})</span></h2>
          <button onClick={() => setOpen(false)} className="icon-btn" aria-label="Close cart"><X size={22} /></button>
        </header>
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <ShoppingCart size={40} className="mb-4 text-lime" />
            <p className="mb-1 font-display text-2xl font-bold uppercase">Your order is empty</p>
            <p className="mb-6 text-fg-2">Add stock from the catalogue to start a trade order.</p>
            <Link to="/shop" className="btn btn-md btn-grape">Browse products</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 divide-y divide-white/10 overflow-y-auto px-5">{lines.map((l) => <CartLine key={l.product.id} line={l} compact />)}</div>
            <footer className="space-y-3 border-t border-white/10 p-5">
              <OrderMeters net={totals.subtotal - totals.couponDiscount} />
              <div className="flex justify-between"><span className="text-fg-2">Subtotal (ex VAT)</span><b className="font-display text-xl">{formatMoney(totals.subtotal)}</b></div>
              <div className="grid grid-cols-2 gap-2">
                <Link to="/cart" className="btn btn-md btn-outline">View cart</Link>
                <Link to="/checkout" className="btn btn-md btn-lime">Checkout</Link>
              </div>
            </footer>
          </>
        )}
      </aside>
    </div>,
    document.body,
  );
}
