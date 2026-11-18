import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import type { z } from 'zod';
import { registerSchema } from '@/features/checkout/schemas';
import { useAuthStore, useCurrentCustomer } from '@/store/authStore';
import { applyFieldErrors, errorMessage } from '@/services/api/client';
import { CheckboxField, TextField } from '@/components/forms/Field';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { safeRedirect } from './LoginPage';

export default function RegisterPage() {
  useDocumentTitle('Create an account');
  const me = useCurrentCustomer();
  const reg = useAuthStore((s) => s.register);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState('');
  const { register, handleSubmit, setError: setFieldError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema), defaultValues: { marketing: false } });
  if (me) return <Navigate to="/account" replace />;
  return (
    <div className="container-x max-w-xl py-10">
      <h1 className="text-5xl leading-none">Create an account</h1>
      <p className="mb-6 mt-2 text-fg-2">Track orders, save addresses and check out faster. Already registered? <Link to="/login" className="link">Sign in</Link></p>
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-200">{error}</p>}
      <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit(async (v) => {
        try {
          await reg({ name: v.name, email: v.email, phone: v.phone, dateOfBirth: v.dateOfBirth, password: v.password, marketing: v.marketing });
          toast.success(`Welcome, ${v.name.split(' ')[0]}. Your account is ready.`);
          navigate(safeRedirect(params.get('redirect'), '/account'), { replace: true });
        } catch (e) {
          if (!applyFieldErrors(e, setFieldError as never, ['name', 'email', 'phone', 'dateOfBirth', 'password'])) setError(errorMessage(e));
        }
      })}>
        <TextField label="Full name" autoComplete="name" {...register('name')} error={errors.name?.message} />
        <TextField label="Date of birth" type="date" autoComplete="bday" {...register('dateOfBirth')} error={errors.dateOfBirth?.message} hint="You must be 18 or over." />
        <TextField label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
        <TextField label="Phone" type="tel" autoComplete="tel" {...register('phone')} error={errors.phone?.message} />
        <TextField label="Password" type="password" autoComplete="new-password" {...register('password')} error={errors.password?.message} hint="8+ characters, a letter and a number." />
        <TextField label="Confirm password" type="password" autoComplete="new-password" {...register('confirm')} error={errors.confirm?.message} />
        <CheckboxField className="sm:col-span-2" label="Email me new flavours and offers (optional)" {...register('marketing')} />
        <CheckboxField className="sm:col-span-2" label={<>I accept the <Link to="/terms" className="link">terms of sale</Link> and <Link to="/privacy" className="link">privacy policy</Link>.</>} {...register('terms')} error={errors.terms?.message} />
        <button disabled={isSubmitting} className="btn btn-lg btn-grape sm:col-span-2">{isSubmitting ? 'Creating account…' : 'Create account'}</button>
      </form>
    </div>
  );
}
