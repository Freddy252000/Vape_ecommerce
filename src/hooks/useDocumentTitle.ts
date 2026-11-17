import { useEffect } from 'react';

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | Kestrel Market` : 'Kestrel Market';
  }, [title]);
}
