import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import type { z } from 'zod';
import { newsletterSchema } from '@/features/checkout/schemas';
import { useSessionStore } from '@/store/sessionStore';

export function NewsletterForm() {
  const subscribe = useSessionStore((s) => s.subscribe);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof newsletterSchema>>({ resolver: zodResolver(newsletterSchema) });
  return (
    <form noValidate onSubmit={handleSubmit(({ email }) => { toast.success(subscribe(email) ? 'Subscribed to trade alerts' : 'You’re already subscribed'); reset(); })} className="w-full">
      <label htmlFor="nl" className="sr-only">Business email</label>
      <div className="flex gap-2">
        <input id="nl" type="email" placeholder="you@yourshop.co.uk" {...register('email')} aria-invalid={!!errors.email} className="input" />
        <button className="btn btn-md btn-lime h-12 shrink-0">Subscribe</button>
      </div>
      {errors.email && <p role="alert" className="mt-1.5 text-sm text-red-300">{errors.email.message}</p>}
    </form>
  );
}
