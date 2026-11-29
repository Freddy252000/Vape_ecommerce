import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import { customerUpdateSchema, userCreateSchema } from '@/features/admin/schemas';
import { api, applyFieldErrors, errorMessage } from '@/services/api/client';
import { TextField } from '@/components/forms/Field';
import { Modal } from '@/components/ui/Modal';
import type { Customer, Role } from '@/types';

interface FV { name: string; email: string; phone: string; dateOfBirth: string; password: string }
const FIELDS = ['name', 'email', 'phone', 'dateOfBirth', 'password'] as const;

/**
 * Add a customer / staff member, or edit an existing account (name, sign-in email, phone, password reset).
 * Staff are accounts with the admin role.
 */
export function UserModal({ role, user, onClose, onSaved }: { role: Role; user?: Customer; onClose: () => void; onSaved: (c: Customer) => void }) {
  const staff = role === 'admin';
  const who = staff ? 'staff member' : 'customer';
  const [show, setShow] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<FV>({
    defaultValues: { name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', dateOfBirth: user?.dateOfBirth ?? '', password: '' },
  });

  const submit = handleSubmit(async (v) => {
    const body = user
      ? { name: v.name, email: v.email, phone: v.phone, ...(v.password ? { password: v.password } : {}) }
      : { role, name: v.name, email: v.email, phone: v.phone, dateOfBirth: v.dateOfBirth, password: v.password };
    const r = (user ? customerUpdateSchema : userCreateSchema).safeParse(body);
    if (!r.success) { for (const i of r.error.issues) setError(i.path[0] as keyof FV, { message: i.message }); return; }
    try {
      const { customer } = user
        ? await api.patch<{ customer: Customer }>(`/admin/customers/${user.id}`, r.data)
        : await api.post<{ customer: Customer }>('/admin/customers', r.data);
      toast.success(user ? (v.password ? 'Details and password updated' : 'Details updated') : `${staff ? 'Staff member' : 'Customer'} added`);
      onSaved(customer);
    } catch (e) {
      if (!applyFieldErrors(e, setError as never, FIELDS)) toast.error(errorMessage(e));
    }
  });

  return (
    <Modal open onClose={onClose} title={user ? `Edit ${user.name}` : `Add ${who}`} className="sm:max-w-lg">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <TextField label="Full name" autoComplete="off" error={errors.name?.message} {...register('name')} />
        <TextField label={staff ? 'Email (used to sign in)' : 'Email'} type="email" autoComplete="off" error={errors.email?.message} {...register('email')} />
        <TextField label="Phone (optional)" type="tel" autoComplete="off" error={errors.phone?.message} {...register('phone')} />
        {!user && !staff && <TextField label="Date of birth (optional)" type="date" hint="If given, they must be 18 or over." error={errors.dateOfBirth?.message} {...register('dateOfBirth')} />}
        <div>
          <TextField label={user ? 'New password (optional)' : 'Password'} type={show ? 'text' : 'password'} autoComplete="new-password"
            hint={user ? 'Leave blank to keep their current password.' : `At least 8 characters with a letter and a number. Share it with the ${who} so they can sign in.`}
            error={errors.password?.message} {...register('password')} />
          <button type="button" onClick={() => setShow((s) => !s)} className="link mt-1.5 inline-flex items-center gap-1 text-sm">{show ? <EyeOff size={14} /> : <Eye size={14} />}{show ? 'Hide' : 'Show'} password</button>
        </div>
        {staff && !user && <p className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-3 text-sm text-amber-100">Staff get full admin access: orders, customers, products, prices, stock and settings.</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn btn-md btn-ghost">Cancel</button>
          <button disabled={isSubmitting} className="btn btn-md btn-lime">{isSubmitting ? 'Saving…' : user ? 'Save changes' : `Add ${who}`}</button>
        </div>
      </form>
    </Modal>
  );
}
