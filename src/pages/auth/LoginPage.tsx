import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import type { z } from 'zod';
import { loginSchema } from '@/features/checkout/schemas';
import { useAuthStore, useCurrentCustomer } from '@/store/authStore';
import { errorMessage } from '@/services/api/client';
import { TextField } from '@/components/forms/Field';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/data/customers';

/** Only allow same-site relative redirects (no //evil.com or absolute URLs). */
export const safeRedirect = (v: string | null, fallback: string) => (v && v.startsWith('/') && !v.startsWith('//') ? v : fallback);

export default function LoginPage() {
  useDocumentTitle('Sign in');
  const me = useCurrentCustomer();
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const redirect = safeRedirect(params.get('redirect'), '/account');
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  if (me) return <Navigate to={redirect} replace />;
  return (
    <div className="container-x max-w-md py-10">
      <h1 className="text-5xl leading-none">Sign in</h1>
      <p className="mb-6 mt-2 text-fg-2">New here? <Link to={`/register${params.get('redirect') ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="link">Create an account</Link></p>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-200">{error}</p>}
      <form noValidate className="space-y-4" onSubmit={handleSubmit(async (v) => {
        try { const u = await login(v.email, v.password); toast.success(`Welcome back, ${u.name.split(' ')[0]}`); navigate(redirect, { replace: true }); }
        catch (e) { setError(errorMessage(e)); }
      })}>
        <TextField label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
        <TextField label="Password" type="password" autoComplete="current-password" {...register('password')} error={errors.password?.message} />
        <button disabled={isSubmitting} className="btn btn-lg btn-grape w-full">{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <div className="panel mt-6 p-4 text-sm">
        <p className="font-semibold">Demo customer account</p>
        <p className="mt-1 text-fg-2">{DEMO_EMAIL} / {DEMO_PASSWORD}. Includes past orders and two saved addresses.</p>
        <button type="button" onClick={() => { setValue('email', DEMO_EMAIL); setValue('password', DEMO_PASSWORD); setError(''); }} className="link mt-2">Fill in demo details</button>
      </div>
      <p className="mt-4 text-center text-sm text-fg-3">Store staff? <Link to="/admin/login" className="link">Admin sign in</Link></p>
    </div>
  );
}
