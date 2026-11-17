import { useEffect, useState } from 'react';

/** Briefly shows a loading state whenever `key` changes, mimicking a network fetch. */
export function useSimulatedLoading(key: string, ms = 280): boolean {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const t = window.setTimeout(() => setLoading(false), ms);
    return () => window.clearTimeout(t);
  }, [key, ms]);
  return loading;
}
