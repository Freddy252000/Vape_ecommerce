import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import type { z } from 'zod';
import { Lock } from 'lucide-react';
import { loginSchema } from '@/features/checkout/schemas';
import { useAuthStore } from '@/store/authStore';
import { errorMessage } from '@/services/api/client';
import { TextField } from '@/components/forms/Field';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ADMIN_EMAIL, ADMIN_PASSWORD } from '@/data/customers';
import { safeRedirect } from '@/pages/auth/LoginPage';

export default function AdminLoginPage() {
  useDocumentTitle('Admin sign in');
  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const redirect = safeRedirect(params.get('redirect'), '/admin');
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  if (user?.role === 'admin') return <Navigate to={redirect.startsWith('/admin') ? redirect : '/admin'} replace />;
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="panel w-full max-w-md p-7">
        <p className="flex items-baseline gap-2 leading-none"><span className="text-gradient font-display text-4xl font-black italic">VAPE</span><span className="font-display text-sm font-bold uppercase tracking-[.25em] text-fg-2">Admin</span></p>
        <h1 className="mt-5 text-4xl leading-none">Staff sign in</h1>
        {user && <p className="mt-3 rounded-xl bg-amber-400/15 px-4 py-3 text-sm text-amber-100">You’re signed in as {user.email}, a customer account. Sign in with an admin account to continue.</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-200">{error}</p>}
        <form noValidate className="mt-5 space-y-4" onSubmit={handleSubmit(async (v) => {
          try {
            const u = await login(v.email, v.password);
            if (u.role !== 'admin') { logout(); setError('This account doesn’t have admin access.'); return; }
            toast.success('Signed in');
            navigate(redirect.startsWith('/admin') ? redirect : '/admin', { replace: true });
          } catch (e) { setError(errorMessage(e)); }
        })}>
          <TextField label="Email" type="email" autoComplete="username" {...register('email')} error={errors.email?.message} />
          <TextField label="Password" type="password" autoComplete="current-password" {...register('password')} error={errors.password?.message} />
          <button disabled={isSubmitting} className="btn btn-lg btn-lime w-full"><Lock size={18} />{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
        </form>
        <div className="mt-6 rounded-xl border border-white/10 p-4 text-sm">
          <p className="font-semibold">Demo admin</p>
          <p className="mt-1 text-fg-2">{ADMIN_EMAIL} / {ADMIN_PASSWORD}</p>
          <button type="button" onClick={() => { setValue('email', ADMIN_EMAIL); setValue('password', ADMIN_PASSWORD); setError(''); }} className="link mt-1.5">Fill in demo details</button>
        </div>
        <Link to="/" className="mt-5 inline-block text-sm text-fg-3 hover:text-fg">← Back to the shop</Link>
      </div>
    </div>
  );
}
