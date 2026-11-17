import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import type { z } from 'zod';
import { LogOut, MapPin, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { addressSchema, COUNTRIES, passwordSchema, profileSchema } from '@/features/checkout/schemas';
import { useAuthStore, useCurrentCustomer } from '@/store/authStore';
import { useOrderStore } from '@/store/orderStore';
import { confirm } from '@/store/confirmStore';
import { ordersForCustomer } from '@/services/repositories/orderRepository';
import { CheckboxField, SelectField, TextField } from '@/components/forms/Field';
import { Modal } from '@/components/ui/Modal';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatMoney } from '@/utils/money';
import { formatDate } from '@/utils/format';
import type { Address } from '@/types';

export default function AccountPage() {
  useDocumentTitle('My account');
  const me = useCurrentCustomer()!;
  const { updateProfile, changePassword, saveAddress, deleteAddress, setDefaultAddress, logout } = useAuthStore();
  const orders = useOrderStore((s) => s.orders);
  const mine = useMemo(() => ordersForCustomer(orders, me.id, me.email), [orders, me.id, me.email]);
  const spent = mine.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.totals.subtotal, 0);
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Address | 'new' | null>(null);

  const profile = useForm<z.infer<typeof profileSchema>>({ resolver: zodResolver(profileSchema), defaultValues: { name: me.name, company: me.company, vatNumber: me.vatNumber ?? '', email: me.email, phone: me.phone } });
  const pw = useForm<z.infer<typeof passwordSchema>>({ resolver: zodResolver(passwordSchema), defaultValues: { current: '', next: '', confirm: '' } });

  return (
    <div className="container-x py-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="font-display text-lg font-bold uppercase tracking-wide text-grape-300">{me.company}</p><h1 className="text-5xl leading-none">Hi, {me.name.split(' ')[0]}</h1><p className="mt-1 text-fg-3">Trade customer since {formatDate(me.createdAt, { month: 'long', year: 'numeric' })}</p></div>
        <button onClick={async () => { if (await confirm({ title: 'Sign out?', body: 'Your basket and favourites stay saved on this device.', confirmLabel: 'Sign out' })) { logout(); toast.success('Signed out'); navigate('/'); } }} className="btn btn-md btn-outline"><LogOut size={17} />Sign out</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Link to="/orders" className="panel p-5 hover:border-grape-400/60"><Package className="text-lime" /><p className="mt-2 font-display text-4xl font-extrabold">{mine.length}</p><p className="text-fg-2">orders, {mine.filter((o) => ['processing', 'dispatched', 'out_for_delivery'].includes(o.status)).length} in progress</p></Link>
        <div className="panel p-5"><p className="text-fg-3">Spent this year (ex VAT)</p><p className="mt-2 font-display text-4xl font-extrabold text-lime">{formatMoney(spent)}</p></div>
        <div className="panel p-5"><p className="text-fg-3">Last order</p><p className="mt-2 font-display text-2xl font-extrabold">{mine[0] ? mine[0].number : 'None yet'}</p>{mine[0] && <Link to={`/orders/${mine[0].id}`} className="link text-sm">View</Link>}</div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <form noValidate onSubmit={profile.handleSubmit((v) => { const r = updateProfile(v); if (!r.ok) return profile.setError('email', { message: r.error }); profile.reset(v); toast.success('Details saved'); })} className="panel p-5">
          <h2 className="mb-4 text-3xl">Business details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Business name" {...profile.register('company')} error={profile.formState.errors.company?.message} />
            <TextField label="VAT number" {...profile.register('vatNumber')} error={profile.formState.errors.vatNumber?.message} />
            <TextField label="Contact name" {...profile.register('name')} error={profile.formState.errors.name?.message} />
            <TextField label="Phone" type="tel" {...profile.register('phone')} error={profile.formState.errors.phone?.message} />
            <TextField label="Email" type="email" className="sm:col-span-2" {...profile.register('email')} error={profile.formState.errors.email?.message} />
          </div>
          <button disabled={!profile.formState.isDirty} className="btn btn-md btn-grape mt-5">Save details</button>
        </form>
        <form noValidate onSubmit={pw.handleSubmit((v) => { const r = changePassword(v.current, v.next); if (!r.ok) return pw.setError('current', { message: r.error }); pw.reset(); toast.success('Password updated'); })} className="panel p-5">
          <h2 className="mb-4 text-3xl">Password</h2>
          <div className="grid gap-4">
            <TextField label="Current password" type="password" autoComplete="current-password" {...pw.register('current')} error={pw.formState.errors.current?.message} />
            <TextField label="New password" type="password" autoComplete="new-password" {...pw.register('next')} error={pw.formState.errors.next?.message} />
            <TextField label="Confirm new password" type="password" autoComplete="new-password" {...pw.register('confirm')} error={pw.formState.errors.confirm?.message} />
          </div>
          <button className="btn btn-md btn-outline mt-5">Update password</button>
        </form>
      </div>

      <section className="mt-6" aria-labelledby="addr-h">
        <div className="mb-3 flex items-center justify-between"><h2 id="addr-h" className="text-3xl">Delivery addresses</h2><button onClick={() => setEditing('new')} className="btn btn-md btn-grape"><Plus size={18} />Add address</button></div>
        {me.addresses.length === 0 ? <p className="panel flex items-center gap-3 p-5 text-fg-2"><MapPin className="text-lime" />No saved addresses yet. Add one to speed up checkout.</p> : (
          <div className="grid gap-3 md:grid-cols-2">
            {me.addresses.map((a) => (
              <div key={a.id} className={`panel p-5 ${a.isDefault ? 'border-lime/60' : ''}`}>
                <div className="mb-1 flex items-center justify-between"><p className="font-display text-2xl font-bold uppercase">{a.label}</p>{a.isDefault && <span className="rounded-full bg-lime px-2.5 py-0.5 text-xs font-bold text-lime-900">Default</span>}</div>
                <p className="leading-relaxed text-fg-2">{a.fullName}{a.company && <>, {a.company}</>}<br />{a.line1}<br />{a.city}{a.county && `, ${a.county}`} {a.postcode}<br />{a.country}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => setEditing(a)} className="btn btn-sm btn-outline"><Pencil size={14} />Edit</button>
                  <button onClick={async () => { if (await confirm({ title: `Delete “${a.label}”?`, body: `${a.line1}, ${a.postcode} will be removed.`, confirmLabel: 'Delete', tone: 'danger' })) { deleteAddress(a.id); toast.success('Address deleted'); } }} className="btn btn-sm btn-ghost text-red-300"><Trash2 size={14} />Delete</button>
                  {!a.isDefault && <button onClick={() => { setDefaultAddress(a.id); toast.success(`${a.label} is now your default`); }} className="btn btn-sm btn-ghost">Make default</button>}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      {editing && <AddressModal address={editing === 'new' ? undefined : editing} me={me} onClose={() => setEditing(null)} onSave={(v, id) => { saveAddress({ ...v, id }); toast.success(id ? 'Address updated' : 'Address saved'); setEditing(null); }} />}
    </div>
  );
}

type AV = z.infer<typeof addressSchema>;
function AddressModal({ address, me, onClose, onSave }: { address?: Address; me: { name: string; phone: string; company: string }; onClose: () => void; onSave: (v: AV, id?: string) => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm<AV>({
    resolver: zodResolver(addressSchema),
    defaultValues: address ? { ...address, company: address.company ?? '', country: address.country as AV['country'] } : { label: 'Shop', fullName: me.name, company: me.company, phone: me.phone, line1: '', city: '', county: '', postcode: '', country: 'United Kingdom', isDefault: false },
  });
  return (
    <Modal open onClose={onClose} title={address ? 'Edit address' : 'Add address'} className="sm:max-w-xl">
      <form noValidate onSubmit={handleSubmit((v) => onSave({ ...v, postcode: v.postcode.toUpperCase() }, address?.id))} className="grid gap-4 sm:grid-cols-2">
        <TextField label="Label" {...register('label')} error={errors.label?.message} hint="For example Shop or Warehouse." />
        <TextField label="Recipient" {...register('fullName')} error={errors.fullName?.message} />
        <TextField label="Business (optional)" {...register('company')} />
        <TextField label="Phone" type="tel" {...register('phone')} error={errors.phone?.message} />
        <TextField label="Street address" className="sm:col-span-2" {...register('line1')} error={errors.line1?.message} />
        <TextField label="Town / city" {...register('city')} error={errors.city?.message} />
        <TextField label="County" {...register('county')} />
        <TextField label="Postcode" {...register('postcode')} error={errors.postcode?.message} />
        <SelectField label="Country" options={COUNTRIES} {...register('country')} />
        <CheckboxField className="sm:col-span-2" label="Make this my default address" {...register('isDefault')} />
        <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={onClose} className="btn btn-md btn-outline">Cancel</button><button className="btn btn-md btn-grape">{address ? 'Save changes' : 'Save address'}</button></div>
      </form>
    </Modal>
  );
}
