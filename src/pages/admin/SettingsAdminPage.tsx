import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { ImageUp, Save, Trash2 } from 'lucide-react';
import { useApi } from '@/features/admin/useApi';
import { settingsInputSchema } from '@/features/admin/schemas';
import { api, ApiError, errorMessage } from '@/services/api/client';
import { useSettingsStore } from '@/store/settingsStore';
import { DEFAULT_SETTINGS, LOGO_MAX_CHARS } from '@/constants/store';
import { AdminHeader, Card, ErrorNote } from '@/components/admin/AdminUi';
import { TextAreaField, TextField } from '@/components/forms/Field';
import { Skeleton } from '@/components/ui/Misc';
import { formatDate } from '@/utils/format';
import type { StoreSettings } from '@/types';

const formSchema = settingsInputSchema.omit({ logo: true });
type FV = Omit<StoreSettings, 'logoUrl' | 'updatedAt'>;
type Key = keyof FV;

interface F { k: Key; label: string; hint?: string; type?: string; area?: boolean; wide?: boolean; placeholder?: string; autoComplete?: string }
const SECTIONS: { title: string; sub: string; fields: F[] }[] = [
  { title: 'Contact', sub: 'Shown in the footer and on order emails.', fields: [
    { k: 'contactName', label: 'Contact name', hint: 'Person or team customers deal with.', placeholder: 'Customer care team' },
    { k: 'email', label: 'Contact email', type: 'email', hint: 'Customers who reply to an order email reach this address.', placeholder: 'help@yourshop.co.uk' },
    { k: 'phone', label: 'Phone', type: 'tel', placeholder: '0113 496 0000' },
    { k: 'whatsapp', label: 'WhatsApp (optional)', type: 'tel', placeholder: '07700 900000' },
    { k: 'openingHours', label: 'Opening hours', wide: true, placeholder: 'Mon–Fri 9 am–5 pm, Sat 10 am–2 pm' },
  ] },
  { title: 'Address', sub: 'Your shop or business address.', fields: [
    { k: 'addressLine1', label: 'Address line 1', wide: true, autoComplete: 'off' },
    { k: 'addressLine2', label: 'Address line 2 (optional)', wide: true, autoComplete: 'off' },
    { k: 'city', label: 'Town / city', autoComplete: 'off' },
    { k: 'postcode', label: 'Postcode', autoComplete: 'off' },
    { k: 'country', label: 'Country', autoComplete: 'off' },
  ] },
  { title: 'Business details', sub: 'Printed in the footer. Leave blank if they don’t apply.', fields: [
    { k: 'companyName', label: 'Registered company name', wide: true, placeholder: 'Your Shop Ltd' },
    { k: 'companyNumber', label: 'Company number' },
    { k: 'vatNumber', label: 'VAT number', placeholder: 'GB123456789' },
    { k: 'registeredOffice', label: 'Registered office address', wide: true, placeholder: 'Your Shop Ltd, 1 High Street, LS1 4DY' },
  ] },
  { title: 'Footer & social', sub: 'Links need the full address, starting with https://', fields: [
    { k: 'aboutText', label: 'About the shop', area: true, wide: true, hint: 'Short paragraph under the logo in the footer.' },
    { k: 'footerText', label: 'Small print', area: true, wide: true, hint: 'Shown after “© year, store name” at the very bottom.' },
    { k: 'instagram', label: 'Instagram', type: 'url', placeholder: 'https://instagram.com/yourshop' },
    { k: 'facebook', label: 'Facebook', type: 'url', placeholder: 'https://facebook.com/yourshop' },
    { k: 'tiktok', label: 'TikTok', type: 'url', placeholder: 'https://tiktok.com/@yourshop' },
  ] },
];

const pick = (s: StoreSettings): FV => { const { logoUrl: _l, updatedAt: _u, ...rest } = s; return rest; };

export default function SettingsAdminPage() {
  const { data, error, reload } = useApi<{ settings: StoreSettings }>('/admin/settings');
  return (
    <>
      <AdminHeader title="Settings" sub={data?.settings.updatedAt ? `Last saved ${formatDate(data.settings.updatedAt)}` : 'Your store’s name, logo and contact details.'} />
      {error ? <ErrorNote message={error} retry={reload} />
        : !data ? <div className="space-y-4">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-56" />)}</div>
        : <SettingsForm initial={data.settings} />}
    </>
  );
}

function SettingsForm({ initial }: { initial: StoreSettings }) {
  const replace = useSettingsStore((s) => s.replace);
  const [saved, setSaved] = useState(initial);
  /** undefined = unchanged, '' = remove, data URL = new upload. */
  const [logo, setLogo] = useState<string | undefined>();
  const [logoErr, setLogoErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const { register, handleSubmit, reset, setError, formState: { errors, isDirty, isSubmitting } } = useForm<FV>({ resolver: zodResolver(formSchema), defaultValues: pick(initial) });
  const preview = logo === undefined ? saved.logoUrl : logo || DEFAULT_SETTINGS.logoUrl;
  const custom = logo === undefined ? saved.logoUrl.startsWith('/api/') : !!logo; // an uploaded logo, not the built-in one
  const dirty = isDirty || logo !== undefined;

  const onFile = async (f: File | undefined) => {
    setLogoErr('');
    if (!f) return;
    try { setLogo(await toLogoDataUrl(f)); } catch (e) { setLogoErr(e instanceof Error ? e.message : 'Couldn’t read that image.'); }
    if (file.current) file.current.value = '';
  };

  const submit = handleSubmit(async (v) => {
    try {
      const { settings } = await api.put<{ settings: StoreSettings }>('/admin/settings', { ...v, ...(logo !== undefined ? { logo } : {}) });
      replace(settings); setSaved(settings); setLogo(undefined); reset(pick(settings));
      toast.success('Settings saved');
    } catch (e) {
      if (e instanceof ApiError && e.fields) for (const [k, m] of Object.entries(e.fields)) k === 'logo' ? setLogoErr(m) : setError(k as Key, { message: m });
      else toast.error(errorMessage(e));
    }
  });

  const field = (f: F) => {
    const common = { label: f.label, hint: f.hint, placeholder: f.placeholder, error: errors[f.k]?.message, className: f.wide ? 'sm:col-span-2' : undefined, ...register(f.k) };
    return f.area ? <TextAreaField key={f.k} rows={3} {...common} /> : <TextField key={f.k} type={f.type ?? 'text'} autoComplete={f.autoComplete} {...common} />;
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5 pb-24">
      <Card title="Branding">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="grid gap-4">
            <TextField label="Store name" hint="Used in the header, page titles, footer and emails." error={errors.storeName?.message} {...register('storeName')} />
            <TextField label="Tagline" hint="Shown under the logo on the home page." error={errors.tagline?.message} {...register('tagline')} />
          </div>
          <div>
            <p className="label">Logo</p>
            <div className="flex min-h-[132px] items-center justify-center rounded-2xl border border-dashed border-white/20 bg-night-950/60 p-4">
              {preview ? <img src={preview} alt="Logo preview" className="max-h-28 max-w-full object-contain" /> : <p className="text-center text-sm text-fg-3">No logo uploaded.<br />The store name is shown as a text logo.</p>}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" className="sr-only" id="logo-file" onChange={(e) => onFile(e.target.files?.[0])} />
              <label htmlFor="logo-file" className="btn btn-sm btn-outline cursor-pointer"><ImageUp size={16} />{preview ? 'Replace logo' : 'Upload logo'}</label>
              {custom && <button type="button" onClick={() => { setLogo(''); setLogoErr(''); }} className="btn btn-sm btn-ghost text-red-300"><Trash2 size={15} />Use default logo</button>}
              {logo !== undefined && <button type="button" onClick={() => { setLogo(undefined); setLogoErr(''); }} className="btn btn-sm btn-ghost">Undo</button>}
            </div>
            {logoErr ? <p role="alert" className="mt-1.5 text-sm text-red-300">{logoErr}</p> : <p className="mt-1.5 text-sm text-fg-3">PNG with a transparent background works best on the dark header. Large images are resized automatically.</p>}
          </div>
        </div>
      </Card>

      {SECTIONS.map((s) => (
        <Card key={s.title} title={s.title}>
          <p className="-mt-2 mb-4 text-sm text-fg-3">{s.sub}</p>
          <div className="grid gap-4 sm:grid-cols-2">{s.fields.map(field)}</div>
        </Card>
      ))}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-night-950/95 px-4 py-3 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-[1280px] items-center justify-end gap-3">
          <p className="mr-auto text-sm text-fg-3" aria-live="polite">{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</p>
          {dirty && <button type="button" onClick={() => { reset(pick(saved)); setLogo(undefined); setLogoErr(''); }} className="btn btn-md btn-ghost">Discard</button>}
          <button type="submit" disabled={!dirty || isSubmitting} className="btn btn-md btn-lime"><Save size={17} />{isSubmitting ? 'Saving…' : 'Save settings'}</button>
        </div>
      </div>
    </form>
  );
}

/** Reads an image as a data URL. Raster images are scaled to fit 600 px so the upload stays small; SVGs are kept as they are. */
async function toLogoDataUrl(f: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(f.type)) throw new Error('Choose a PNG, JPG, WebP, GIF or SVG image.');
  const raw = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error('Couldn’t read that file.')); r.readAsDataURL(f); });
  if (f.type === 'image/svg+xml') {
    if (raw.length > LOGO_MAX_CHARS) throw new Error('That SVG is too large. Use a file under 500 KB.');
    return raw;
  }
  const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('That image couldn’t be opened.')); i.src = raw; });
  const scale = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight));
  if (scale === 1 && raw.length <= LOGO_MAX_CHARS && f.type !== 'image/gif') return raw;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * scale)); c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  let out = c.toDataURL('image/png');
  if (out.length > LOGO_MAX_CHARS) out = c.toDataURL('image/webp', 0.9);
  if (out.length > LOGO_MAX_CHARS) throw new Error('That image is too detailed to use as a logo. Try a simpler or smaller file.');
  return out;
}
