import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import type { z } from 'zod';
import { registerSchema } from '@/features/checkout/schemas';
import { useAuthStore, useCurrentCustomer } from '@/store/authStore';
import { CheckboxField, TextField } from '@/components/forms/Field';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function RegisterPage() {
  useDocumentTitle('Open a trade account');
  const me = useCurrentCustomer();
  const reg = useAuthStore((s) => s.register);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema), defaultValues: { vatNumber: '' } });
  if (me) return <Navigate to="/account" replace />;
  return (
    <div className="container-x max-w-xl py-10">
      <h1 className="text-5xl leading-none">Open a trade account</h1>
      <p className="mb-6 mt-2 text-fg-2">For UK and Irish retailers. Already registered? <Link to="/login" className="link">Sign in</Link></p>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-200">{error}</p>}
      <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit((v) => {
        const r = reg({ name: v.name, email: v.email, phone: v.phone, company: v.company, vatNumber: v.vatNumber, password: v.password });
        if (!r.ok) return setError(r.error);
        toast.success(`Welcome, ${v.name.split(' ')[0]}. Your trade account is open.`);
        navigate(params.get('redirect') || '/account', { replace: true });
      })}>
        <TextField label="Business name" autoComplete="organization" {...register('company')} error={errors.company?.message} />
        <TextField label="VAT number (optional)" {...register('vatNumber')} error={errors.vatNumber?.message} />
        <TextField label="Your name" autoComplete="name" {...register('name')} error={errors.name?.message} />
        <TextField label="Phone" type="tel" autoComplete="tel" {...register('phone')} error={errors.phone?.message} />
        <TextField label="Email" type="email" autoComplete="email" className="sm:col-span-2" {...register('email')} error={errors.email?.message} />
        <TextField label="Password" type="password" autoComplete="new-password" {...register('password')} error={errors.password?.message} hint="8+ characters, a letter and a number." />
        <TextField label="Confirm password" type="password" autoComplete="new-password" {...register('confirm')} error={errors.confirm?.message} />
        <CheckboxField className="sm:col-span-2" label="I am 18 or over." {...register('over18')} error={errors.over18?.message} />
        <CheckboxField className="sm:col-span-2" label={<>I accept the <Link to="/terms" className="link">terms of trade</Link> and <Link to="/privacy" className="link">privacy policy</Link>.</>} {...register('terms')} error={errors.terms?.message} />
        <button className="btn btn-lg btn-grape sm:col-span-2">Open trade account</button>
      </form>
      <p className="mt-5 text-xs text-fg-3">Demo only: accounts are stored in this browser and never sent to a server.</p>
    </div>
  );
}
