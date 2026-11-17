import { Link } from 'react-router-dom';
import { BadgeCheck, Clock, ShieldCheck, Truck } from 'lucide-react';
import { Logo } from './Logo';
import { NewsletterForm } from './NewsletterForm';
import { categories } from '@/data/catalog';

const perks = [
  { icon: Truck, t: 'Free delivery over £150', b: 'Tracked, age-verified' },
  { icon: Clock, t: 'Order by 3 pm', b: 'Same-day dispatch' },
  { icon: BadgeCheck, t: 'TPD & MHRA compliant', b: 'Every product notified' },
  { icon: ShieldCheck, t: 'Trade only, 18+', b: 'Business accounts' },
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10 bg-night-950/70 pb-24 lg:pb-0">
      <div className="container-x grid grid-cols-2 gap-5 border-b border-white/10 py-8 lg:grid-cols-4">
        {perks.map(({ icon: I, t, b }) => <div key={t} className="flex items-start gap-3"><I size={22} className="mt-0.5 shrink-0 text-lime" /><div><p className="font-display text-lg font-bold uppercase leading-tight">{t}</p><p className="text-sm text-fg-3">{b}</p></div></div>)}
      </div>
      <div className="container-x grid gap-10 py-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mb-4 mt-4 text-fg-2">Trade prices on vape hardware and e-liquids for UK and Irish retailers. Get restock alerts and new-flavour drops by email.</p>
          <NewsletterForm />
        </div>
        {[
          { h: 'Shop', l: categories.map((c) => ({ to: `/category/${c.slug}`, t: c.name })) },
          { h: 'Trade', l: [{ to: '/wholesale-tiers', t: 'Wholesale tiers' }, { to: '/register', t: 'Open a trade account' }, { to: '/orders', t: 'Track orders' }, { to: '/faq', t: 'FAQ' }] },
          { h: 'Policies', l: [{ to: '/delivery', t: 'Delivery' }, { to: '/returns', t: 'Returns' }, { to: '/terms', t: 'Terms of trade' }, { to: '/privacy', t: 'Privacy' }] },
        ].map((c) => (
          <div key={c.h}>
            <h3 className="mb-3 text-xl">{c.h}</h3>
            <ul className="space-y-2 text-fg-2">{c.l.map((x) => <li key={x.to}><Link to={x.to} className="hover:text-fg">{x.t}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <p className="container-x py-5 text-sm text-fg-3">© 2026 Vape Wholesale (demo). Not for sale to persons under 18. No real orders or payments are processed. Products shown are fictional.</p>
      </div>
    </footer>
  );
}
