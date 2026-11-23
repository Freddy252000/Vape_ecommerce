import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { faqs } from '@/data/content';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useBrandText } from '@/store/settingsStore';
import { Breadcrumbs, PageHeader } from '@/components/ui/Misc';

export default function FaqPage() {
  useDocumentTitle('FAQ');
  const b = useBrandText();
  return (
    <div className="container-x max-w-3xl py-6">
      <PageHeader title="FAQ"><Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'FAQ' }]} /></PageHeader>
      {faqs.map((g) => (
        <section key={g.group} className="mb-8">
          <h2 className="mb-3 text-3xl">{g.group}</h2>
          <div className="panel divide-y divide-white/10">
            {g.items.map((f) => (
              <details key={f.q} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold">{b(f.q)}<ChevronDown size={18} className="shrink-0 text-fg-3 transition-transform group-open:rotate-180" /></summary>
                <p className="pb-5 leading-relaxed text-fg-2">{b(f.a)}</p>
              </details>
            ))}
          </div>
        </section>
      ))}
      <Link to="/deals" className="btn btn-md btn-lime">See this week’s deals</Link>
    </div>
  );
}
