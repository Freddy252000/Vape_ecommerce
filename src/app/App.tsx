import { RouterProvider, createBrowserRouter, createMemoryRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { routes } from './routes';
import { ConfirmHost } from '@/components/ui/ConfirmHost';

const router = import.meta.env.MODE === 'preview' ? createMemoryRouter(routes) : createBrowserRouter(routes);

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <ConfirmHost />
      <Toaster position="bottom-center" containerStyle={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 96px)' }}
        toastOptions={{ duration: 2600, style: { borderRadius: '14px', background: '#f6f4ff', color: '#17133d', fontWeight: 600, fontSize: '14px' }, success: { iconTheme: { primary: '#7434f0', secondary: '#fff' } } }} />
    </>
  );
}
