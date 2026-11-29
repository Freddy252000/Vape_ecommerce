import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import type { z } from 'zod';
import { KeyRound, Save } from 'lucide-react';
import { adminProfileSchema } from '@/features/admin/schemas';
import { passwordSchema } from '@/features/checkout/schemas';
import { api, applyFieldErrors, errorMessage } from '@/services/api/client';
import { useAuthStore, useCurrentCustomer } from '@/store/authStore';
import { AdminHeader, Card } from '@/components/admin/AdminUi';
import { TextField } from '@/components/forms/Field';
import type { Customer } from '@/types';

/** The signed-in admin's own sign-in details. */
export default function AdminAccountPage() {
  const me = useCurrentCustomer()!;
  const profile = useForm<z.infer<typeof adminProfileSchema>>({ resolver: zodResolver(adminProfileSchema), defaultValues: { name: me.name, email: me.email, phone: me.phone } });
  const pw = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema), defaultValues: { current: '', next: '', confirm: '' } });

  const saveProfile = profile.handleSubmit(async (v) => {
    try {
      const { user } = await api.put<{ user: Customer }>('/admin/me', v);
      useAuthStore.setState({ user });
      profile.reset({ name: user.name, email: user.email, phone: user.phone });
      toast.success(user.email !== me.email ? `Saved. Sign in with ${user.email} from now on.` : 'Details saved');
    } catch (e) { if (!applyFieldErrors(e, profile.setError as never, ['name', 'email', 'phone'])) toast.error(errorMessage(e)); }
  });

  const savePassword = pw.handleSubmit(async (v) => {
    try { await useAuthStore.getState().changePassword(v.current, v.next, v.confirm); pw.reset(); toast.success('Password changed. Use the new one next time you sign in.'); }
    catch (e) { if (!applyFieldErrors(e, pw.setError as never, ['current', 'next', 'confirm'])) toast.error(errorMessage(e)); }
  });

  return (
    <>
      <AdminHeader title="My account" sub="Your own sign-in details. Other staff can’t see or change your password." />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Details">
          <form onSubmit={saveProfile} noValidate className="grid gap-4">
            <TextField label="Full name" autoComplete="name" error={profile.formState.errors.name?.message} {...profile.register('name')} />
            <TextField label="Email (your username)" type="email" autoComplete="username" hint="You sign in to the admin with this email." error={profile.formState.errors.email?.message} {...profile.register('email')} />
            <TextField label="Phone (optional)" type="tel" autoComplete="tel" error={profile.formState.errors.phone?.message} {...profile.register('phone')} />
            <div><button disabled={!profile.formState.isDirty || profile.formState.isSubmitting} className="btn btn-md btn-lime"><Save size={17} />{profile.formState.isSubmitting ? 'Saving…' : 'Save details'}</button></div>
          </form>
        </Card>
        <Card title="Password">
          <form onSubmit={savePassword} noValidate className="grid gap-4">
            <TextField label="Current password" type="password" autoComplete="current-password" error={pw.formState.errors.current?.message} {...pw.register('current')} />
            <TextField label="New password" type="password" autoComplete="new-password" hint="At least 8 characters with a letter and a number." error={pw.formState.errors.next?.message} {...pw.register('next')} />
            <TextField label="Confirm new password" type="password" autoComplete="new-password" error={pw.formState.errors.confirm?.message} {...pw.register('confirm')} />
            <div><button disabled={pw.formState.isSubmitting} className="btn btn-md btn-outline"><KeyRound size={17} />{pw.formState.isSubmitting ? 'Changing…' : 'Change password'}</button></div>
          </form>
        </Card>
      </div>
    </>
  );
}
