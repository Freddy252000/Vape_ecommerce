import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ShieldCheck, UserPlus } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { AdminHeader, Card, ErrorNote, FilterChips, Table } from '@/components/admin/AdminUi';
import { Pagination, Skeleton } from '@/components/ui/Misc';
import { UserModal } from '@/components/admin/UserModal';
import { formatMoney } from '@/utils/money';
import { formatDate } from '@/utils/format';

type Row = { id: string; role: 'customer' | 'admin'; name: string; email: string; phone: string; marketing: boolean; createdAt: string; orders: number; spent: number; lastOrder: string | null };

export default function CustomersAdminPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const sort = params.get('sort') ?? 'recent';
  const role = params.get('role') ?? 'all';
  const page = params.get('page') ?? '1';
  const [text, setText] = useState(q);
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();
  useEffect(() => setText(q), [q]);
  const set = (patch: Record<string, string | null>) => setParams((prev) => {
    const n = new URLSearchParams(prev);
    for (const [k, v] of Object.entries(patch)) { if (v && v !== 'all') n.set(k, v); else n.delete(k); }
    if (!('page' in patch)) n.delete('page');
    return n;
  });
  const { data, loading, error, reload } = useApi<{ customers: Row[]; total: number; page: number; pageCount: number }>(`/admin/customers?${new URLSearchParams({ q, sort, role, page })}`);
  return (
    <>
      <AdminHeader title="Customers" sub={data ? `${data.total.toLocaleString()} accounts` : ' '}>
        <button onClick={() => setAdding(true)} className="btn btn-md btn-lime"><UserPlus size={18} />Add customer</button>
      </AdminHeader>
      {adding && <UserModal role="customer" onClose={() => setAdding(false)} onSaved={(c) => { setAdding(false); navigate(`/admin/customers/${c.id}`); }} />}
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
        <form className="relative xl:w-80" onSubmit={(e) => { e.preventDefault(); set({ q: text.trim() || null }); }}>
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-3" /><label htmlFor="cq" className="sr-only">Search customers</label>
          <input id="cq" type="search" value={text} onChange={(e) => setText(e.target.value)} onBlur={() => text.trim() !== q && set({ q: text.trim() || null })} placeholder="Name or email" className="input h-10 pl-10" />
        </form>
        <FilterChips label="Role" value={role} onChange={(v) => set({ role: v })} options={[{ value: 'all', label: 'All' }, { value: 'customer', label: 'Customers' }, { value: 'admin', label: 'Staff' }]} />
        <label htmlFor="cs" className="sr-only">Sort by</label>
        <select id="cs" value={sort} onChange={(e) => set({ sort: e.target.value })} className="input h-10 xl:w-48"><option value="recent">Newest first</option><option value="spent">Highest spend</option><option value="orders">Most orders</option><option value="name">Name A–Z</option></select>
      </div>
      {error ? <ErrorNote message={error} retry={reload} /> : (
        <Card pad={false}>
          {loading && !data ? <div className="space-y-2 p-5">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div> : (
            <Table head={['Customer', 'Joined', 'Orders', 'Lifetime spend', 'Last order', 'Marketing']} empty={data?.customers.length === 0 && <p className="p-5 text-fg-3">No customers match.</p>} className={loading ? 'opacity-60' : ''}>
              {data?.customers.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/admin/customers/${c.id}`} className="font-semibold hover:text-lime">{c.name}</Link>{c.role === 'admin' && <span className="ml-2 inline-flex items-center gap-1 rounded bg-grape-600/40 px-1.5 text-xs font-bold text-grape-300"><ShieldCheck size={12} />Staff</span>}<span className="block text-xs text-fg-3">{c.email}</span></td>
                  <td className="whitespace-nowrap text-fg-2">{formatDate(c.createdAt)}</td>
                  <td className="tabular-nums">{c.orders}</td>
                  <td className="tabular-nums font-semibold">{formatMoney(c.spent)}</td>
                  <td className="whitespace-nowrap text-fg-2">{c.lastOrder ? formatDate(c.lastOrder) : '—'}</td>
                  <td>{c.marketing ? 'Opted in' : <span className="text-fg-3">No</span>}</td>
                </tr>
              ))}
            </Table>
          )}
          {data && data.pageCount > 1 && <div className="border-t border-white/10 p-4"><Pagination className="" page={data.page} pageCount={data.pageCount} onChange={(p) => set({ page: String(p) })} /></div>}
        </Card>
      )}
    </>
  );
}
