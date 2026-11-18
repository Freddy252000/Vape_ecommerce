import { useEffect } from 'react';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | Vape Store` : 'Vape Store: vape kits, pods & e-liquids';
  }, [title]);
}
