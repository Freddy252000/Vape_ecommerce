import { useForm } from 'react-hook-form';
import { api, errorMessage } from '@/services/api/client';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import type { z } from 'zod';
import { newsletterSchema } from '@/features/checkout/schemas';

export function NewsletterForm() {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.infer<typeof newsletterSchema>>({ resolver: zodResolver(newsletterSchema) });
  return (
    <form noValidate onSubmit={handleSubmit(async ({ email }) => { try { const r = await api.post<{ alreadySubscribed: boolean }>('/newsletter', { email }); toast.success(r.alreadySubscribed ? 'You’re already subscribed' : 'Subscribed. Watch your inbox for offers.'); reset(); } catch (e) { toast.error(errorMessage(e)); } })} className="w-full">
      <label htmlFor="nl" className="sr-only">Email address</label>
      <div className="flex flex-wrap gap-2">
        <input id="nl" type="email" placeholder="you@example.com" {...register('email')} aria-invalid={!!errors.email} className="input min-w-[200px] flex-1" />
        <button disabled={isSubmitting} className="btn btn-md btn-lime h-12 shrink-0">Subscribe</button>
      </div>
      {errors.email && <p role="alert" className="mt-1.5 text-sm text-red-300">{errors.email.message}</p>}
    </form>
  );
}
