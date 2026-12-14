import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { ExternalLink, Loader2, Save, Trash2 } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { productInputSchema, stockAdjustSchema, type ProductInput } from '@/features/admin/schemas';
import { api, ApiError, errorMessage } from '@/services/api/client';
import { grossMarginPercent } from '@/services/pricing';
import { refreshCatalog } from '@/store/catalogStore';
import { confirm } from '@/store/confirmStore';
import { brands, categories, departmentOf } from '@/data/taxonomy';
import { AdminHeader, Card, ErrorNote } from '@/components/admin/AdminUi';
import { CheckboxField, SelectField, TextAreaField, TextField } from '@/components/forms/Field';
import { ModelImage } from '@/components/product/ModelImage';
import { Breadcrumbs, Skeleton } from '@/components/ui/Misc';
import { formatMoney } from '@/utils/money';
import { formatDate } from '@/utils/format';
import type { ModelKind, Product } from '@/types';

/** The form edits prices in pounds and lists as text; this converts to the API's pence and arrays. */
interface FormValues {
  name: string; brandId: string; categorySlug: string; flavour: string; flavourNotes: string;
  nicType: 'salt' | 'freebase' | 'none'; nicotine: string; meta: string; packSize: string;
  description: string; highlights: string; specs: string;
  price: string; wasPrice: string; cost: string; stock: string; sku: string; barcode: string;
  kind: ModelKind; body: string; accent: string; liquid: string;
  tags: string[]; active: boolean;
}
type LogRow = { delta: number; reason: string; note: string | null; at: string; by: string | null };

const KIND_FOR: Record<string, ModelKind> = { 'ready-to-vape': 'stick', 'prefilled-pods': 'pods', 'pod-kits': 'podkit', 'nic-salts': 'bottle', shortfills: 'chubby', coils: 'coil', drinks: 'can', chocolates: 'bar', sweets: 'pouch', crisps: 'tube' };
const pounds = (p?: number | null) => (p ? (p / 100).toFixed(2) : '');
const pence = (s: string) => Math.round(Number(s.replace(/[£,\s]/g, '')) * 100);

function toForm(p?: Product): FormValues {
  return {
    name: p?.name ?? '', brandId: p?.brandId ?? brands[0].id, categorySlug: p?.categorySlug ?? categories[0].slug, flavour: p?.flavour ?? '', flavourNotes: p?.flavourNotes ?? '',
    nicType: p?.nicType ?? 'salt', nicotine: p?.nicotine ?? '20mg nic salt', meta: p?.meta ?? '', packSize: String(p?.packSize ?? 1),
    description: p?.description ?? '', highlights: (p?.highlights ?? []).join('\n'), specs: Object.entries(p?.specs ?? {}).map(([k, v]) => `${k}: ${v}`).join('\n'),
    price: pounds(p?.price), wasPrice: pounds(p?.wasPrice), cost: pounds(p?.cost), stock: String(p?.stock ?? 0), sku: p?.sku ?? '', barcode: p?.barcode ?? '',
    kind: p?.model.kind ?? 'stick', body: p?.model.body ?? '#7c3aed', accent: p?.model.accent ?? '#a3e635', liquid: p?.model.liquid ?? '#c084fc',
    tags: p?.tags ?? [], active: p?.active ?? true,
  };
}
function toInput(v: FormValues): ProductInput {
  return {
    name: v.name, brandId: v.brandId, categorySlug: v.categorySlug, flavour: v.flavour || undefined, flavourNotes: v.flavourNotes || undefined,
    nicType: v.nicType, nicotine: v.nicotine, meta: v.meta, packSize: Number(v.packSize),
    description: v.description, highlights: v.highlights.split('\n').map((s) => s.trim()).filter(Boolean),
    specs: Object.fromEntries(v.specs.split('\n').map((l) => l.split(/:(.*)/s).map((s) => s.trim())).filter(([k, val]) => k && val).map(([k, val]) => [k, val])),
    price: pence(v.price), wasPrice: v.wasPrice.trim() ? pence(v.wasPrice) : null, cost: v.cost.trim() ? pence(v.cost) : 0,
    stock: Number(v.stock), sku: v.sku, barcode: v.barcode,
    model: { kind: v.kind, body: v.body, accent: v.accent, liquid: v.liquid || undefined },
    tags: v.tags as ProductInput['tags'], active: v.active,
  };
}
const MAP: Record<string, keyof FormValues> = { 'model.body': 'body', 'model.accent': 'accent', 'model.liquid': 'liquid', 'model.kind': 'kind' };

export default function ProductEditPage() {
  const { id } = useParams();
  const isNew = id === 'new';
  const { data, setData, loading, error, reload } = useApi<{ product: Product; inventoryLog: LogRow[] }>(isNew ? null : `/admin/products/${id}`);
  if (!isNew && error) return <ErrorNote message={error} retry={reload} />;
  if (!isNew && (loading || !data)) return <div className="space-y-4"><Skeleton className="h-12 w-1/2" /><Skeleton className="h-96" /></div>;
  return <Editor key={data?.product.id ?? 'new'} product={data?.product} log={data?.inventoryLog ?? []} onSaved={(product, inventoryLog) => setData({ product, inventoryLog: inventoryLog ?? data?.inventoryLog ?? [] })} reloadLog={reload} />;
}

function Editor({ product, log, onSaved, reloadLog }: { product?: Product; log: LogRow[]; onSaved: (p: Product, log?: LogRow[]) => void; reloadLog: () => void }) {
  const navigate = useNavigate();
  const { register, handleSubmit, watch, setValue, setError, reset, formState: { errors, isDirty, isSubmitting } } = useForm<FormValues>({ defaultValues: toForm(product) });
  const v = watch();
  useEffect(() => {
    if (product) return;
    setValue('kind', KIND_FOR[v.categorySlug] ?? 'stick');
    if (departmentOf(v.categorySlug) === 'sweets') { setValue('nicType', 'none'); setValue('nicotine', 'Food & drink'); }
  }, [v.categorySlug]); // eslint-disable-line react-hooks/exhaustive-deps
  const preview = toInput(v);
  const margin = grossMarginPercent({ price: preview.price, cost: preview.cost });

  const save = handleSubmit(async (form) => {
    const parsed = productInputSchema.safeParse(toInput(form));
    if (!parsed.success) {
      for (const i of parsed.error.issues) { const k = MAP[i.path.join('.')] ?? (i.path[0] as keyof FormValues); setError(k, { message: i.message }); }
      toast.error('Some fields need fixing.');
      return;
    }
    try {
      const { product: saved } = product ? await api.put<{ product: Product }>(`/admin/products/${product.id}`, parsed.data) : await api.post<{ product: Product }>('/admin/products', parsed.data);
      toast.success(product ? 'Product saved' : 'Product created');
      void refreshCatalog();
      if (!product) { navigate(`/admin/products/${saved.id}`, { replace: true }); return; }
      reset(toForm(saved)); onSaved(saved); reloadLog();
    } catch (e) {
      if (e instanceof ApiError && e.fields) for (const [k, m] of Object.entries(e.fields)) setError((MAP[k] ?? k) as keyof FormValues, { message: m });
      toast.error(errorMessage(e));
    }
  });

  const remove = async () => {
    if (!product || !(await confirm({ title: `Delete ${product.name}?`, body: 'This can’t be undone. Products that appear on orders can only be hidden.', confirmLabel: 'Delete', tone: 'danger' }))) return;
    try { await api.delete(`/admin/products/${product.id}`); toast.success('Product deleted'); void refreshCatalog(); navigate('/admin/products'); }
    catch (e) { toast.error(errorMessage(e)); }
  };

  const err = (k: keyof FormValues) => errors[k]?.message as string | undefined;
  return (
    <>
      <Breadcrumbs items={[{ label: 'Products', to: '/admin/products' }, { label: product?.name ?? 'New product' }]} />
      <AdminHeader title={product ? 'Edit product' : 'New product'} sub={product ? `${product.id} · added ${formatDate(product.createdAt)}` : 'Fill in the details, then save to add it to the shop.'}>
        {product?.active && <Link to={`/product/${product.id}`} target="_blank" className="btn btn-md btn-outline"><ExternalLink size={16} />View in shop</Link>}
        {product && <button type="button" onClick={remove} className="btn btn-md btn-ghost text-red-300"><Trash2 size={16} />Delete</button>}
        <button type="button" onClick={save} disabled={isSubmitting || (!!product && !isDirty)} className="btn btn-md btn-lime">{isSubmitting ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}Save</button>
      </AdminHeader>

      <form noValidate onSubmit={save} className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Card title="Details">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Name" className="sm:col-span-2" {...register('name')} error={err('name')} />
              <SelectField label="Brand" options={brands.map((b) => ({ value: b.id, label: b.name }))} {...register('brandId')} error={err('brandId')} />
              <SelectField label="Category" options={categories.map((c) => ({ value: c.slug, label: c.name }))} {...register('categorySlug')} error={err('categorySlug')} />
              <TextField label="Flavour (optional)" {...register('flavour')} error={err('flavour')} />
              <TextField label="Short spec line" placeholder="10ml · 20mg" {...register('meta')} error={err('meta')} />
              <TextAreaField label="Flavour notes (optional)" className="sm:col-span-2" rows={2} {...register('flavourNotes')} error={err('flavourNotes')} />
              <TextAreaField label="Description" className="sm:col-span-2" rows={5} {...register('description')} error={err('description')} />
              <TextAreaField label="Highlights" hint="One per line." rows={4} {...register('highlights')} error={err('highlights')} />
              <TextAreaField label="Specifications" hint="One per line, as Name: Value." rows={4} {...register('specs')} error={err('specs')} />
            </div>
          </Card>
          <Card title="Nicotine and pack">
            <div className="grid gap-4 sm:grid-cols-3">
              <SelectField label="Nicotine type" options={[{ value: 'salt', label: 'Nic salt' }, { value: 'freebase', label: 'Freebase' }, { value: 'none', label: 'None / hardware' }]} {...register('nicType')} />
              <TextField label="Nicotine label" {...register('nicotine')} error={err('nicotine')} />
              <TextField label="Pack size" type="number" min={1} {...register('packSize')} error={err('packSize')} />
            </div>
            {v.nicType !== 'none' && <p className="mt-3 text-sm text-fg-3">The UK nicotine warning is shown automatically. TPD: e-liquids ≤10ml at ≤20mg/ml; pods ≤2ml.</p>}
          </Card>
          <Card title="3D model">
            <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField label="Model shape" options={[{ value: 'stick', label: 'Ready-to-vape' }, { value: 'pods', label: 'Pod pack' }, { value: 'podkit', label: 'Pod kit' }, { value: 'bottle', label: '10ml bottle' }, { value: 'chubby', label: '100ml shortfill' }, { value: 'coil', label: 'Coil pack' }, { value: 'can', label: 'Drinks can' }, { value: 'bar', label: 'Chocolate bar' }, { value: 'pouch', label: 'Sweets pouch' }, { value: 'tube', label: 'Crisp tube' }]} {...register('kind')} />
                {(['body', 'accent', 'liquid'] as const).map((k) => (
                  <div key={k}><label htmlFor={`f-${k}`} className="label capitalize">{k} colour</label><div className="flex gap-2"><input type="color" aria-label={`${k} colour picker`} value={/^#[0-9a-f]{6}$/i.test(v[k]) ? v[k] : '#000000'} onChange={(e) => setValue(k, e.target.value, { shouldDirty: true })} className="h-12 w-12 shrink-0 cursor-pointer rounded-xl border border-white/15 bg-transparent" /><input id={`f-${k}`} {...register(k)} className="input" /></div>{err(k) && <p role="alert" className="mt-1.5 text-sm text-red-300">{err(k)}</p>}</div>
                ))}
              </div>
              <div className="aspect-square rounded-2xl bg-white p-2"><ModelImage spec={preview.model} label={{ brand: brands.find((b) => b.id === v.brandId)?.name ?? '', title: v.flavour || v.name.split(':')[0], line: v.meta, warning: v.nicType !== 'none' }} alt="Model preview" bg={false} /></div>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Pricing">
            <div className="grid grid-cols-2 gap-4">
              <TextField label="Price (inc VAT) £" inputMode="decimal" {...register('price')} error={err('price')} />
              <TextField label="Was price £" inputMode="decimal" hint="Optional, for offers." {...register('wasPrice')} error={err('wasPrice')} />
              <TextField label="Unit cost (ex VAT) £" inputMode="decimal" className="col-span-2" {...register('cost')} error={err('cost')} />
            </div>
            <p className="mt-3 text-sm text-fg-2">Gross margin <b className={margin < 25 ? 'text-amber-300' : 'text-lime'}>{Number.isFinite(margin) ? margin : 0}%</b>{preview.price > 0 && <> · {formatMoney(Math.round(preview.price / 1.2) - preview.cost)} profit per unit</>}</p>
          </Card>
          <Card title="Inventory">
            <div className="grid grid-cols-2 gap-4">
              <TextField label="SKU" {...register('sku')} error={err('sku')} />
              <TextField label="Barcode (EAN-13)" inputMode="numeric" {...register('barcode')} error={err('barcode')} />
              {!product && <TextField label="Opening stock" type="number" min={0} className="col-span-2" {...register('stock')} error={err('stock')} />}
            </div>
            {product && <StockAdjust product={product} log={log} onDone={(p) => { onSaved(p); reloadLog(); }} />}
          </Card>
          <Card title="Visibility">
            <CheckboxField label="Show in shop" {...register('active')} />
            <fieldset className="mt-4"><legend className="label">Badges</legend>
              <div className="grid grid-cols-2 gap-2">{([['best-seller', 'Best seller'], ['new', 'New arrival'], ['top-rated', 'Top rated'], ['deal', 'Deal']] as const).map(([t, l]) => <label key={t} className="flex items-center gap-2 text-sm"><input type="checkbox" value={t} {...register('tags')} className="h-[18px] w-[18px] accent-lime" />{l}</label>)}</div>
            </fieldset>
          </Card>
        </div>
      </form>
    </>
  );
}

function StockAdjust({ product, log, onDone }: { product: Product; log: LogRow[]; onDone: (p: Product) => void }) {
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState<'delivery' | 'count' | 'damaged' | 'returned' | 'other'>('delivery');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    const body = { delta: Number(delta), reason, note: note.trim() || undefined };
    const r = stockAdjustSchema.safeParse(body);
    if (!r.success) return setError(r.error.issues[0].message);
    setBusy(true); setError('');
    try { const { product: p } = await api.post<{ product: Product }>(`/admin/products/${product.id}/stock`, r.data); toast.success(`Stock is now ${p.stock}`); setDelta(''); setNote(''); onDone(p); void refreshCatalog(); }
    catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };
  return (
    <div className="mt-4 border-t border-white/10 pt-4">
      <p className="text-sm text-fg-3">In stock</p>
      <p className="text-3xl font-semibold">{product.stock.toLocaleString()}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div><label htmlFor="sd" className="label">Add or remove</label><input id="sd" inputMode="numeric" value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="+50 or -3" className="input h-11" /></div>
        <div><label htmlFor="sr" className="label">Reason</label><select id="sr" value={reason} onChange={(e) => setReason(e.target.value as typeof reason)} className="input h-11"><option value="delivery">Delivery in</option><option value="count">Stock count</option><option value="damaged">Damaged</option><option value="returned">Customer return</option><option value="other">Other</option></select></div>
        <input aria-label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" maxLength={200} className="input col-span-2 h-11" />
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
      <button type="button" disabled={busy || !delta.trim()} onClick={submit} className="btn btn-md btn-outline mt-3 w-full">{busy ? <Loader2 size={16} className="animate-spin" /> : null}Adjust stock</button>
      {log.length > 0 && (
        <ul className="mt-4 max-h-56 space-y-2 overflow-y-auto text-sm">
          {log.map((l, i) => <li key={i} className="flex justify-between gap-3"><span><span className={l.delta > 0 ? 'font-semibold text-lime' : 'font-semibold text-red-300'}>{l.delta > 0 ? '+' : ''}{l.delta}</span> <span className="text-fg-2">{l.reason}{l.note && `: ${l.note}`}</span></span><span className="shrink-0 text-xs text-fg-3">{formatDate(l.at, { day: 'numeric', month: 'short' })}</span></li>)}
        </ul>
      )}
    </div>
  );
}
