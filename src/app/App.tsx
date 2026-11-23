import { useEffect } from 'react';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { routes } from './routes';
import { ConfirmHost } from '@/components/ui/ConfirmHost';
import { useCatalogStore } from '@/store/catalogStore';
import { useAuthStore } from '@/store/authStore';
import { useSettingsStore } from '@/store/settingsStore';

const router = createBrowserRouter(routes);

export default function App() {
  useEffect(() => {
    void useCatalogStore.getState().load();
    void useSettingsStore.getState().load();
    // Wait for the saved token to be read from localStorage before verifying it with the server.
    const auth = useAuthStore.persist;
    if (auth.hasHydrated()) void useAuthStore.getState().init();
    else return auth.onFinishHydration(() => void useAuthStore.getState().init());
  }, []);
  return (
    <>
      <RouterProvider router={router} />
      <ConfirmHost />
      <Toaster position="bottom-center" containerStyle={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 96px)' }}
        toastOptions={{ duration: 2600, style: { borderRadius: '14px', background: '#f6f4ff', color: '#17133d', fontWeight: 600, fontSize: '14px' }, success: { iconTheme: { primary: '#7434f0', secondary: '#fff' } } }} />
    </>
  );
}
