import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BadgeCheck, Eye, EyeOff, Star, Trash2 } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { api, errorMessage } from '@/services/api/client';
import { confirm } from '@/store/confirmStore';
import { AdminHeader, Card, ErrorNote, FilterChips } from '@/components/admin/AdminUi';
import { Pagination, Skeleton } from '@/components/ui/Misc';
import { cn, formatDate } from '@/utils/format';
import type { Review } from '@/types';

type Resp = { reviews: Review[]; total: number; page: number; pageCount: number };

export default function ReviewsAdminPage() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'all';
  const rating = params.get('rating') ?? 'all';
  const page = params.get('page') ?? '1';
  const set = (patch: Record<string, string>) => setParams((prev) => {
    const n = new URLSearchParams(prev);
    for (const [k, v] of Object.entries(patch)) { if (v && v !== 'all') n.set(k, v); else n.delete(k); }
    if (!('page' in patch)) n.delete('page');
    return n;
  });
  const { data, setData, loading, error, reload } = useApi<Resp>(`/admin/reviews?${new URLSearchParams({ status, rating: rating === 'all' ? '0' : rating, page })}`);
  const moderate = async (r: Review, next: 'published' | 'hidden') => {
    try { await api.patch(`/admin/reviews/${r.id}`, { status: next }); setData({ ...data!, reviews: data!.reviews.map((x) => (x.id === r.id ? { ...x, status: next } : x)) }); toast.success(next === 'hidden' ? 'Review hidden from the shop' : 'Review published'); }
    catch (e) { toast.error(errorMessage(e)); }
  };
  const remove = async (r: Review) => {
    if (!(await confirm({ title: 'Delete this review?', body: 'This can’t be undone. Hiding it keeps a record instead.', confirmLabel: 'Delete', tone: 'danger' }))) return;
    try { await api.delete(`/admin/reviews/${r.id}`); setData({ ...data!, total: data!.total - 1, reviews: data!.reviews.filter((x) => x.id !== r.id) }); toast.success('Review deleted'); }
    catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <>
      <AdminHeader title="Reviews" sub={data ? `${data.total.toLocaleString()} reviews` : ' '} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row">
        <FilterChips label="Status" value={status} onChange={(v) => set({ status: v })} options={[{ value: 'all', label: 'All' }, { value: 'published', label: 'Published' }, { value: 'hidden', label: 'Hidden' }]} />
        <FilterChips label="Rating" value={rating} onChange={(v) => set({ rating: v })} options={[{ value: 'all', label: 'Any rating' }, ...[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n}★` }))]} />
      </div>
      {error ? <ErrorNote message={error} retry={reload} /> : loading && !data ? <div className="space-y-3">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28" />)}</div> : (
        <div className={cn('space-y-3', loading && 'opacity-60')}>
          {data?.reviews.length === 0 && <p className="panel p-5 text-fg-3">No reviews match.</p>}
          {data?.reviews.map((r) => (
            <Card key={r.id} className={r.status === 'hidden' ? 'opacity-70' : ''}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><span className="flex" aria-label={`${r.rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={15} aria-hidden className={i <= r.rating ? 'fill-amber-400 text-amber-400' : 'text-white/20'} />)}</span><b>{r.title}</b>{r.status === 'hidden' && <span className="rounded bg-white/10 px-1.5 text-xs font-bold uppercase text-fg-3">Hidden</span>}</div>
                  <p className="mt-1.5 text-fg-2">{r.body}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm text-fg-3">{r.author}, {formatDate(r.date)}{r.verified && <span className="inline-flex items-center gap-1 text-lime"><BadgeCheck size={14} />Verified buyer</span>} · <Link to={`/admin/products/${r.productId}`} className="hover:text-fg">{r.productName}</Link></p>
                </div>
                <div className="flex gap-1">
                  {r.status === 'hidden'
                    ? <button onClick={() => moderate(r, 'published')} className="btn btn-sm btn-outline"><Eye size={15} />Publish</button>
                    : <button onClick={() => moderate(r, 'hidden')} className="btn btn-sm btn-outline"><EyeOff size={15} />Hide</button>}
                  <button onClick={() => remove(r)} className="btn btn-sm btn-ghost text-red-300" aria-label="Delete review"><Trash2 size={15} /></button>
                </div>
              </div>
            </Card>
          ))}
          {data && data.pageCount > 1 && <Pagination className="" page={data.page} pageCount={data.pageCount} onChange={(p) => set({ page: String(p) })} />}
        </div>
      )}
    </>
  );
}
