import { Link } from 'react-router-dom';
import { policies } from '@/data/content';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useBrandText } from '@/store/settingsStore';
import { Breadcrumbs, PageHeader } from '@/components/ui/Misc';
import { cn } from '@/utils/format';

export default function PolicyPage({ policyKey }: { policyKey: string }) {
  const p = policies[policyKey];
  useDocumentTitle(p.title);
  const b = useBrandText();
  return (
    <div className="container-x py-6">
      <PageHeader title={p.title} sub={`Updated ${p.updated}`}><Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: p.title }]} /></PageHeader>
      <div className="grid gap-8 lg:grid-cols-[200px_1fr]">
        <nav className="flex gap-1 overflow-x-auto no-scrollbar lg:flex-col" aria-label="Policies">
          {Object.entries(policies).map(([k, v]) => <Link key={k} to={`/${k}`} className={cn('shrink-0 rounded-xl px-4 py-2 font-display text-lg font-bold uppercase', k === policyKey ? 'bg-grape-600 text-white' : 'text-fg-2 hover:bg-white/10')}>{v.title}</Link>)}
        </nav>
        <article className="prose-policy max-w-2xl">
          <p className="!text-lg !text-fg">{b(p.intro)}</p>
          {p.sections.map((s) => <section key={s.heading} className="mt-6"><h2 className="mb-2 text-3xl">{s.heading}</h2>{s.body.map((t, i) => <p key={i}>{b(t)}</p>)}</section>)}
        </article>
      </div>
    </div>
  );
}
