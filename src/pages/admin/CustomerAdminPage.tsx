import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Pencil, Phone, ShieldCheck } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { api, errorMessage } from '@/services/api/client';
import { confirm } from '@/store/confirmStore';
import { useCurrentCustomer } from '@/store/authStore';
import { ageOn } from '@/features/checkout/schemas';
import { AdminHeader, Card, ErrorNote, StatTile, Table } from '@/components/admin/AdminUi';
import { PaymentPill, StatusPill } from '@/components/common/OrderBits';
import { Breadcrumbs, Skeleton } from '@/components/ui/Misc';
import { UserModal } from '@/components/admin/UserModal';
import { formatMoney } from '@/utils/money';
import { formatDate } from '@/utils/format';
import type { Customer, Order } from '@/types';

export default function CustomerAdminPage() {
  const { id } = useParams();
  const me = useCurrentCustomer();
  const { data, setData, loading, error, reload } = useApi<{ customer: Customer; orders: Order[] }>(`/admin/customers/${id}`);
  const [editing, setEditing] = useState(false);
  if (error) return <ErrorNote message={error} retry={reload} />;
  if (loading || !data) return <div className="space-y-4"><Skeleton className="h-12 w-1/2" /><Skeleton className="h-64" /></div>;
  const { customer: c, orders } = data;
  const live = orders.filter((o) => o.status !== 'cancelled');
  const spent = live.reduce((s, o) => s + o.totals.total, 0);
  const toggleRole = async () => {
    const role = c.role === 'admin' ? 'customer' : 'admin';
    if (!(await confirm({ title: role === 'admin' ? `Make ${c.name} a staff member?` : `Remove ${c.name} from staff?`, body: role === 'admin' ? 'They will be able to see every order and customer and change products, prices and stock.' : 'They will become a regular customer account.', confirmLabel: role === 'admin' ? 'Make staff' : 'Remove access', tone: role === 'admin' ? 'default' : 'danger' }))) return;
    try { const r = await api.patch<{ customer: Customer }>(`/admin/customers/${c.id}`, { role }); setData({ ...data, customer: r.customer }); toast.success('Role updated'); }
    catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <>
      <Breadcrumbs items={[{ label: 'Customers', to: '/admin/customers' }, { label: c.name }]} />
      {editing && <UserModal role={c.role} user={c} onClose={() => setEditing(false)} onSaved={(customer) => { setEditing(false); setData({ ...data, customer }); }} />}
      <AdminHeader title={c.name} sub={<>Joined {formatDate(c.createdAt, { day: 'numeric', month: 'long', year: 'numeric' })}{c.role === 'admin' && <span className="ml-2 inline-flex items-center gap-1 rounded bg-grape-600/40 px-1.5 text-xs font-bold text-grape-300"><ShieldCheck size={12} />Staff</span>}</>}>
        {c.id === me?.id ? <Link to="/admin/account" className="btn btn-md btn-outline"><Pencil size={16} />My account</Link> : (
          <>
            <button onClick={() => setEditing(true)} className="btn btn-md btn-lime"><Pencil size={16} />Edit details</button>
            <button onClick={toggleRole} className="btn btn-md btn-outline">{c.role === 'admin' ? 'Remove from staff' : 'Make staff'}</button>
          </>
        )}
      </AdminHeader>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label="Lifetime spend" value={formatMoney(spent)} />
        <StatTile label="Orders" value={String(orders.length)} hint={`${orders.length - live.length} cancelled`} />
        <StatTile label="Average order" value={formatMoney(live.length ? Math.round(spent / live.length) : 0)} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_340px]">
        <Card title="Orders" pad={false}>
          <Table head={['Order', 'Date', 'Status', 'Payment', 'Total']} empty={orders.length === 0 && <p className="p-5 text-fg-3">No orders yet.</p>}>
            {orders.map((o) => <tr key={o.id}><td><Link to={`/admin/orders/${o.id}`} className="font-semibold text-lime hover:underline">{o.number}</Link></td><td className="text-fg-2">{formatDate(o.createdAt)}</td><td><StatusPill status={o.status} /></td><td><PaymentPill status={o.paymentStatus} /></td><td className="tabular-nums font-semibold">{formatMoney(o.totals.total)}</td></tr>)}
          </Table>
        </Card>
        <div className="space-y-4">
          <Card title="Contact">
            <p className="flex items-center gap-2 text-sm"><Mail size={15} className="text-fg-3" />{c.email}</p>
            <p className="mt-1.5 flex items-center gap-2 text-sm"><Phone size={15} className="text-fg-3" />{c.phone || '—'}</p>
            {c.dateOfBirth && <p className="mt-3 text-sm text-fg-2">Age {ageOn(c.dateOfBirth)} (born {formatDate(c.dateOfBirth)})</p>}
            <p className="mt-1.5 text-sm text-fg-2">Marketing emails: <b className="text-fg">{c.marketing ? 'opted in' : 'not opted in'}</b></p>
          </Card>
          <Card title="Addresses">
            {c.addresses.length === 0 ? <p className="text-fg-3">None saved.</p> : <ul className="space-y-3 text-sm">{c.addresses.map((a) => <li key={a.id}><b>{a.label}</b>{a.isDefault && <span className="ml-2 text-xs text-lime">Default</span>}<span className="block text-fg-2">{a.line1}, {a.city} {a.postcode}, {a.country}</span></li>)}</ul>}
          </Card>
        </div>
      </div>
    </>
  );
}
