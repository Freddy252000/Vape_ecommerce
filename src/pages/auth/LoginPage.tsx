import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import type { z } from 'zod';
import { loginSchema } from '@/features/checkout/schemas';
import { useAuthStore, useCurrentCustomer } from '@/store/authStore';
import { TextField } from '@/components/forms/Field';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/data/customers';

export default function LoginPage() {
  useDocumentTitle('Trade sign in');
  const me = useCurrentCustomer();
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const redirect = params.get('redirect') || '/account';
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  if (me) return <Navigate to={redirect} replace />;
  return (
    <div className="container-x max-w-md py-10">
      <h1 className="text-5xl leading-none">Trade sign in</h1>
      <p className="mb-6 mt-2 text-fg-2">New here? <Link to={`/register${params.get('redirect') ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="link">Open a trade account</Link></p>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-200">{error}</p>}
      <form noValidate className="space-y-4" onSubmit={handleSubmit((v) => { const r = login(v.email, v.password); if (!r.ok) return setError(r.error); toast.success('Signed in'); navigate(redirect, { replace: true }); })}>
        <TextField label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
        <TextField label="Password" type="password" autoComplete="current-password" {...register('password')} error={errors.password?.message} />
        <button className="btn btn-lg btn-grape w-full">Sign in</button>
      </form>
      <div className="panel mt-6 p-4 text-sm">
        <p className="font-semibold">Demo trade account</p>
        <p className="mt-1 text-fg-2">{DEMO_EMAIL} / {DEMO_PASSWORD}. Includes past orders and two delivery addresses.</p>
        <button type="button" onClick={() => { setValue('email', DEMO_EMAIL); setValue('password', DEMO_PASSWORD); setError(''); }} className="link mt-2">Fill in demo details</button>
      </div>
    </div>
  );
}
