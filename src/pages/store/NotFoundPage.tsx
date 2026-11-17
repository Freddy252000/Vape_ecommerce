import { Link } from 'react-router-dom';
import { CloudOff } from 'lucide-react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { SearchBox } from '@/components/common/SearchBox';

export default function NotFoundPage({ message }: { message?: string }) {
  useDocumentTitle('Page not found');
  return (
    <div className="container-x flex flex-col items-center py-16 text-center">
      <p className="text-gradient font-display text-[130px] font-black italic leading-none">404</p>
      <CloudOff size={36} className="-mt-3 mb-3 text-lime" />
      <h1 className="text-4xl">This page went up in vapour</h1>
      <p className="mt-2 max-w-md text-fg-2">{message ?? 'The link may be broken or the page moved. Search the catalogue or head home.'}</p>
      <SearchBox className="mt-6 w-full max-w-lg" />
      <div className="mt-5 flex gap-3"><Link to="/" className="btn btn-md btn-grape">Go home</Link><Link to="/shop" className="btn btn-md btn-outline">All products</Link></div>
    </div>
  );
}
