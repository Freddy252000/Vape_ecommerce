import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Pencil, UserMinus, UserPlus } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { api, errorMessage } from '@/services/api/client';
import { confirm } from '@/store/confirmStore';
import { useCurrentCustomer } from '@/store/authStore';
import { AdminHeader, Card, ErrorNote, Table } from '@/components/admin/AdminUi';
import { UserModal } from '@/components/admin/UserModal';
import { Skeleton } from '@/components/ui/Misc';
import { formatDate } from '@/utils/format';
import type { Customer } from '@/types';

type Row = { id: string; name: string; email: string; phone: string; createdAt: string };

/** Staff = accounts with the admin role. */
export default function StaffAdminPage() {
  const me = useCurrentCustomer();
  const { data, loading, error, reload } = useApi<{ customers: Row[]; total: number }>('/admin/customers?role=admin&sort=name');
  const [editing, setEditing] = useState<Customer | 'new' | null>(null);

  const edit = async (id: string) => {
    try { setEditing((await api.get<{ customer: Customer }>(`/admin/customers/${id}`)).customer); }
    catch (e) { toast.error(errorMessage(e)); }
  };
  const removeAccess = async (s: Row) => {
    if (!(await confirm({ title: `Remove ${s.name} from staff?`, body: 'They lose admin access straight away and become a regular customer account. Their past actions stay on record.', confirmLabel: 'Remove access', tone: 'danger' }))) return;
    try { await api.patch(`/admin/customers/${s.id}`, { role: 'customer' }); toast.success(`${s.name} removed from staff`); void reload(); }
    catch (e) { toast.error(errorMessage(e)); }
  };

  return (
    <>
      <AdminHeader title="Staff" sub={data ? `${data.total} ${data.total === 1 ? 'person has' : 'people have'} admin access` : ' '}>
        <button onClick={() => setEditing('new')} className="btn btn-md btn-lime"><UserPlus size={18} />Add staff</button>
      </AdminHeader>
      {error ? <ErrorNote message={error} retry={reload} /> : (
        <Card pad={false}>
          {loading && !data ? <div className="space-y-2 p-5">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div> : (
            <Table head={['Name', 'Email (sign-in)', 'Phone', 'Added', '']}>
              {data?.customers.map((s) => {
                const self = s.id === me?.id;
                return (
                  <tr key={s.id}>
                    <td className="font-semibold">{s.name}{self && <span className="ml-2 rounded bg-lime/20 px-1.5 text-xs font-bold text-lime">You</span>}</td>
                    <td className="text-fg-2">{s.email}</td>
                    <td className="text-fg-2">{s.phone || '—'}</td>
                    <td className="whitespace-nowrap text-fg-2">{formatDate(s.createdAt)}</td>
                    <td className="whitespace-nowrap text-right">
                      {self ? <Link to="/admin/account" className="btn btn-sm btn-ghost">My account</Link> : (
                        <>
                          <button onClick={() => edit(s.id)} className="btn btn-sm btn-ghost" aria-label={`Edit ${s.name}`}><Pencil size={15} />Edit</button>
                          <button onClick={() => removeAccess(s)} className="btn btn-sm btn-ghost text-red-300" aria-label={`Remove ${s.name} from staff`}><UserMinus size={15} /></button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </Table>
          )}
        </Card>
      )}
      <p className="mt-4 text-sm text-fg-3">To make an existing customer a staff member, open them under Customers and choose “Make staff”.</p>
      {editing && <UserModal role="admin" user={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void reload(); }} />}
    </>
  );
}
