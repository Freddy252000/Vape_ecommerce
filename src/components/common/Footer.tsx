import { Link } from 'react-router-dom';
import { BadgeCheck, Clock, Facebook, Instagram, Mail, MapPin, MessageCircle, Music2, Phone, ShieldCheck, Truck } from 'lucide-react';
import { Logo } from './Logo';
import { NewsletterForm } from './NewsletterForm';
import { categoriesIn } from '@/data/taxonomy';
import { PaymentIcons } from './PaymentIcons';
import { useStoreSettings } from '@/store/settingsStore';
import { cn } from '@/utils/format';

const perks = [
  { icon: Truck, t: 'Free delivery over £25', b: 'Tracked, ID-checked' },
  { icon: Clock, t: 'Order by 3 pm', b: 'Same-day dispatch' },
  { icon: BadgeCheck, t: 'TPD & MHRA compliant', b: 'Every product notified' },
  { icon: ShieldCheck, t: 'Adults 18+ only', b: 'Challenge 25 on delivery' },
];

export function Footer() {
  const s = useStoreSettings();
  const address = s.addressLine1 || s.city ? [s.addressLine1, s.addressLine2, s.city, s.postcode, s.country].filter(Boolean) : [];
  const wa = s.whatsapp.replace(/[^\d]/g, '').replace(/^0/, '44');
  const socials = [{ href: s.instagram, l: 'Instagram', I: Instagram }, { href: s.facebook, l: 'Facebook', I: Facebook }, { href: s.tiktok, l: 'TikTok', I: Music2 }].filter((x) => x.href);
  const hasContact = !!(s.contactName || address.length || s.phone || s.whatsapp || s.email || s.openingHours || socials.length);
  const hasCompany = !!(s.registeredOffice || s.companyName || s.companyNumber || s.vatNumber);
  return (
    <footer className="mt-20 border-t border-white/10 bg-night-950/70 pb-24 lg:pb-0">
      <div className="container-x grid grid-cols-2 gap-5 border-b border-white/10 py-8 lg:grid-cols-4">
        {perks.map(({ icon: I, t, b }) => <div key={t} className="flex items-start gap-3"><I size={22} className="mt-0.5 shrink-0 text-lime" /><div><p className="font-display text-lg font-bold uppercase leading-tight">{t}</p><p className="text-sm text-fg-3">{b}</p></div></div>)}
      </div>
      <div className={cn('container-x grid gap-10 py-12 sm:grid-cols-2', hasContact ? 'lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_1.3fr]' : 'lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]')}>
        <div className="max-w-sm">
          <Logo />
          {s.aboutText && <p className="mt-4 text-fg-2">{s.aboutText}</p>}
          <div className="mt-4"><NewsletterForm /></div>
        </div>
        {[
          { h: 'Vapes', l: [{ to: '/vapes', t: 'All vapes' }, ...categoriesIn('vapes').map((c) => ({ to: `/category/${c.slug}`, t: c.name }))] },
          { h: 'Sweets & Snacks', l: [{ to: '/sweets', t: 'All sweets & snacks' }, ...categoriesIn('sweets').map((c) => ({ to: `/category/${c.slug}`, t: c.name }))] },
          { h: 'Help', l: [{ to: '/deals', t: 'Deals' }, { to: '/register', t: 'Create an account' }, { to: '/orders', t: 'Track orders' }, { to: '/faq', t: 'FAQ' }] },
          { h: 'Policies', l: [{ to: '/delivery', t: 'Delivery' }, { to: '/returns', t: 'Returns' }, { to: '/terms', t: 'Terms of sale' }, { to: '/privacy', t: 'Privacy' }] },
        ].map((c) => (
          <div key={c.h}>
            <h3 className="mb-3 text-xl">{c.h}</h3>
            <ul className="space-y-2 text-fg-2">{c.l.map((x) => <li key={x.to}><Link to={x.to} className="hover:text-fg">{x.t}</Link></li>)}</ul>
          </div>
        ))}
        {hasContact && (
          <div>
            <h3 className="mb-3 text-xl">Contact</h3>
            <ul className="space-y-2.5 text-fg-2">
              {s.contactName && <li className="font-semibold text-fg">{s.contactName}</li>}
              {address.length > 0 && <li className="flex gap-2"><MapPin size={17} className="mt-0.5 shrink-0 text-lime" aria-hidden /><address className="not-italic">{address.map((l, i) => <span key={i} className="block">{l}</span>)}</address></li>}
              {s.phone && <li className="flex gap-2"><Phone size={17} className="mt-0.5 shrink-0 text-lime" aria-hidden /><a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`} className="hover:text-fg">{s.phone}</a></li>}
              {s.whatsapp && <li className="flex gap-2"><MessageCircle size={17} className="mt-0.5 shrink-0 text-lime" aria-hidden /><a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="hover:text-fg">WhatsApp {s.whatsapp}</a></li>}
              {s.email && <li className="flex gap-2"><Mail size={17} className="mt-0.5 shrink-0 text-lime" aria-hidden /><a href={`mailto:${s.email}`} className="break-all hover:text-fg">{s.email}</a></li>}
              {s.openingHours && <li className="flex gap-2"><Clock size={17} className="mt-0.5 shrink-0 text-lime" aria-hidden /><span>{s.openingHours}</span></li>}
            </ul>
            {socials.length > 0 && (
              <div className="mt-4 flex gap-2">
                {socials.map(({ href, l, I }) => <a key={l} href={href} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label={l}><I size={19} /></a>)}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="border-t border-white/10">
        {hasCompany && (
          // Phones: one detail per line. Wider screens: two lines (who and where; numbers and email). Labels never split from values.
          <div className="container-x space-y-1 pt-7 text-center text-[15px] leading-relaxed text-fg-2">
            <p>
              {s.registeredOffice && <span className="block sm:inline"><b className="whitespace-nowrap text-fg">Registered Office:</b> {s.registeredOffice}</span>}
              {s.companyName && <span className="block sm:inline">{s.registeredOffice && <span className="hidden sm:inline"> – </span>}Registered in England <b className="whitespace-nowrap text-fg">{s.companyName}</b></span>}
            </p>
            <p>
              {[
                s.companyNumber && { l: 'Company Registration Number', v: s.companyNumber },
                s.vatNumber && { l: 'VAT Number', v: s.vatNumber },
                s.email && { l: 'Email', v: <a href={`mailto:${s.email}`} className="hover:text-fg hover:underline">{s.email}</a> },
              ].filter(Boolean).map((x, i) => {
                const { l, v } = x as { l: string; v: React.ReactNode };
                return <span key={l} className="block whitespace-nowrap sm:inline">{i > 0 && <span className="hidden sm:inline">, </span>}<b className="text-fg">{l}:</b> {v}</span>;
              })}
            </p>
          </div>
        )}
        <p className="container-x pt-5 text-center text-sm text-fg-3">© {new Date().getFullYear()} {s.storeName} – All Rights Reserved.{s.footerText && ` ${s.footerText}`}</p>
        <div className="container-x flex flex-col items-center gap-3 py-6">
          <p className="text-sm font-semibold text-fg-2">We accept</p>
          <PaymentIcons className="justify-center" />
        </div>
      </div>
    </footer>
  );
}
