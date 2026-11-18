import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { couponInputSchema } from '@/features/admin/schemas';
import { api, ApiError, errorMessage } from '@/services/api/client';
import { confirm } from '@/store/confirmStore';
import { AdminHeader, Card, ErrorNote, Table } from '@/components/admin/AdminUi';
import { CheckboxField, SelectField, TextField } from '@/components/forms/Field';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Misc';
import { formatMoney } from '@/utils/money';
import { formatDate } from '@/utils/format';
import type { Coupon } from '@/types';

const describe = (c: Coupon) => (c.type === 'percent' ? `${c.value}% off` : c.type === 'fixed' ? `${formatMoney(c.value)} off` : 'Free delivery');
const state = (c: Coupon) => (!c.active ? { l: 'Paused', cls: 'text-fg-3' } : new Date(c.expiresAt) < new Date() ? { l: 'Expired', cls: 'text-red-300' } : { l: 'Live', cls: 'text-lime' });

export default function CouponsAdminPage() {
  const { data, setData, loading, error, reload } = useApi<{ coupons: Coupon[] }>('/admin/coupons');
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null);
  const remove = async (c: Coupon) => {
    if (!(await confirm({ title: `Delete ${c.code}?`, body: 'Shoppers will no longer be able to use it. Past orders keep their discount.', confirmLabel: 'Delete', tone: 'danger' }))) return;
    try { await api.delete(`/admin/coupons/${c.code}`); setData({ coupons: data!.coupons.filter((x) => x.code !== c.code) }); toast.success('Code deleted'); }
    catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <>
      <AdminHeader title="Promo codes" sub="Codes are checked again on the server when an order is placed."><button onClick={() => setEditing('new')} className="btn btn-md btn-lime"><Plus size={18} />New code</button></AdminHeader>
      {error ? <ErrorNote message={error} retry={reload} /> : (
        <Card pad={false}>
          {loading && !data ? <div className="space-y-2 p-5">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div> : (
            <Table head={['Code', 'Discount', 'Minimum spend', 'Expires', 'Status', 'Uses', '']}>
              {data?.coupons.map((c) => {
                const s = state(c);
                return (
                  <tr key={c.code}>
                    <td><span className="rounded-lg border border-dashed border-lime/60 px-2 py-0.5 font-display text-lg font-bold">{c.code}</span><span className="mt-1 block text-xs text-fg-3">{c.description}</span></td>
                    <td>{describe(c)}</td>
                    <td className="tabular-nums">{c.minSubtotal ? formatMoney(c.minSubtotal) : '—'}</td>
                    <td className="whitespace-nowrap text-fg-2">{formatDate(c.expiresAt)}</td>
                    <td className={`font-semibold ${s.cls}`}>{s.l}</td>
                    <td className="tabular-nums">{c.uses ?? 0}</td>
                    <td className="whitespace-nowrap text-right"><button onClick={() => setEditing(c)} className="btn btn-sm btn-ghost" aria-label={`Edit ${c.code}`}><Pencil size={15} /></button><button onClick={() => remove(c)} className="btn btn-sm btn-ghost text-red-300" aria-label={`Delete ${c.code}`}><Trash2 size={15} /></button></td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Card>
      )}
      {editing && <CouponModal coupon={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={(c) => { setData({ coupons: editing === 'new' ? [c, ...(data?.coupons ?? [])] : (data?.coupons ?? []).map((x) => (x.code === c.code ? c : x)) }); setEditing(null); }} />}
    </>
  );
}

interface FV { code: string; type: Coupon['type']; value: string; minSubtotal: string; description: string; expiresAt: string; active: boolean }

function CouponModal({ coupon, onClose, onSaved }: { coupon?: Coupon; onClose: () => void; onSaved: (c: Coupon) => void }) {
  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting } } = useForm<FV>({
    defaultValues: coupon
      ? { code: coupon.code, type: coupon.type, value: coupon.type === 'fixed' ? (coupon.value / 100).toFixed(2) : String(coupon.value), minSubtotal: coupon.minSubtotal ? (coupon.minSubtotal / 100).toFixed(2) : '', description: coupon.description, expiresAt: coupon.expiresAt.slice(0, 10), active: coupon.active ?? true }
      : { code: '', type: 'percent', value: '10', minSubtotal: '', description: '', expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10), active: true },
  });
  const type = watch('type');
  const submit = handleSubmit(async (v) => {
    const body = { code: v.code, type: v.type, value: v.type === 'fixed' ? Math.round(Number(v.value) * 100) : v.type === 'percent' ? Number(v.value) : 0, minSubtotal: v.minSubtotal ? Math.round(Number(v.minSubtotal) * 100) : 0, description: v.description, expiresAt: `${v.expiresAt}T23:59:59Z`, active: v.active };
    const r = couponInputSchema.safeParse(body);
    if (!r.success) { for (const i of r.error.issues) setError(i.path[0] as keyof FV, { message: i.message }); return; }
    try {
      const { coupon: c } = coupon ? await api.put<{ coupon: Coupon }>(`/admin/coupons/${coupon.code}`, r.data) : await api.post<{ coupon: Coupon }>('/admin/coupons', r.data);
      toast.success(coupon ? 'Code updated' : 'Code created'); onSaved(c);
    } catch (e) {
      if (e instanceof ApiError && e.fields) for (const [k, m] of Object.entries(e.fields)) setError(k as keyof FV, { message: m });
      else toast.error(errorMessage(e));
    }
  });
  return (
    <Modal open onClose={onClose} title={coupon ? `Edit ${coupon.code}` : 'New promo code'} className="sm:max-w-lg">
      <form noValidate onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <TextField label="Code" disabled={!!coupon} className="uppercase" {...register('code')} error={errors.code?.message} />
        <SelectField label="Type" options={[{ value: 'percent', label: 'Percent off' }, { value: 'fixed', label: 'Amount off' }, { value: 'freeship', label: 'Free delivery' }]} {...register('type')} />
        {type !== 'freeship' && <TextField label={type === 'percent' ? 'Percent off' : 'Amount off (£)'} inputMode="decimal" {...register('value')} error={errors.value?.message} />}
        <TextField label="Minimum spend (£, optional)" inputMode="decimal" {...register('minSubtotal')} error={errors.minSubtotal?.message} />
        <TextField label="Description shown to shoppers" className="sm:col-span-2" {...register('description')} error={errors.description?.message} />
        <TextField label="Expires" type="date" {...register('expiresAt')} error={errors.expiresAt?.message} />
        <CheckboxField label="Live" className="self-end pb-3" {...register('active')} />
        <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={onClose} className="btn btn-md btn-outline">Cancel</button><button disabled={isSubmitting} className="btn btn-md btn-grape">{coupon ? 'Save changes' : 'Create code'}</button></div>
      </form>
    </Modal>
  );
}
