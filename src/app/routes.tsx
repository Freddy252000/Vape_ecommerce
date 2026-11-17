import { lazy, Suspense, type ReactNode } from 'react';
import type { RouteObject } from 'react-router-dom';
import StoreLayout, { RequireAuth } from '@/layouts/StoreLayout';
import { Skeleton } from '@/components/ui/Misc';

const L = {
  Home: lazy(() => import('@/pages/store/HomePage')),
  Shop: lazy(() => import('@/pages/store/ShopPage')),
  Product: lazy(() => import('@/pages/store/ProductPage')),
  Cart: lazy(() => import('@/pages/store/CartPage')),
  Checkout: lazy(() => import('@/pages/store/CheckoutPage')),
  Confirm: lazy(() => import('@/pages/store/OrderConfirmationPage')),
  Tiers: lazy(() => import('@/pages/store/TiersPage')),
  Favourites: lazy(() => import('@/pages/store/FavouritesPage')),
  Faq: lazy(() => import('@/pages/store/FaqPage')),
  Policy: lazy(() => import('@/pages/store/PolicyPage')),
  NotFound: lazy(() => import('@/pages/store/NotFoundPage')),
  Login: lazy(() => import('@/pages/auth/LoginPage')),
  Register: lazy(() => import('@/pages/auth/RegisterPage')),
  Account: lazy(() => import('@/pages/account/AccountPage')),
  Orders: lazy(() => import('@/pages/account/OrdersPage')),
  OrderDetails: lazy(() => import('@/pages/account/OrderDetailsPage')),
};

const Fallback = () => <div className="container-x space-y-4 py-10"><Skeleton className="h-12 w-1/3" /><Skeleton className="h-72 w-full" /></div>;
const s = (el: ReactNode) => <Suspense fallback={<Fallback />}>{el}</Suspense>;
const auth = (el: ReactNode) => <RequireAuth>{s(el)}</RequireAuth>;

export const routes: RouteObject[] = [{
  element: <StoreLayout />,
  children: [
    { path: '/', element: s(<L.Home />) },
    { path: '/shop', element: s(<L.Shop />) },
    { path: '/category/:slug', element: s(<L.Shop />) },
    { path: '/deals', element: s(<L.Shop deals />) },
    { path: '/product/:id', element: s(<L.Product />) },
    { path: '/cart', element: s(<L.Cart />) },
    { path: '/checkout', element: s(<L.Checkout />) },
    { path: '/order-confirmation/:id', element: s(<L.Confirm />) },
    { path: '/wholesale-tiers', element: s(<L.Tiers />) },
    { path: '/favourites', element: s(<L.Favourites />) },
    { path: '/faq', element: s(<L.Faq />) },
    ...['delivery', 'returns', 'privacy', 'terms'].map((k) => ({ path: `/${k}`, element: s(<L.Policy policyKey={k} />) })),
    { path: '/login', element: s(<L.Login />) },
    { path: '/register', element: s(<L.Register />) },
    { path: '/account', element: auth(<L.Account />) },
    { path: '/orders', element: auth(<L.Orders />) },
    { path: '/orders/:id', element: auth(<L.OrderDetails />) },
    { path: '*', element: s(<L.NotFound />) },
  ],
}];
