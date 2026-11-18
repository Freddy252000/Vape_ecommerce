import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/services/api/client';
import type { Review } from '@/types';

export function useProductReviews(productId: string) {
  const [list, setList] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    setLoading(true);
    api.get<{ reviews: Review[] }>(`/products/${productId}/reviews`)
      .then((r) => { if (live) setList(r.reviews); })
      .catch(() => { if (live) setList([]); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [productId]);
  const add = useCallback(async (v: { author: string; title: string; body: string; rating: number }) => {
    const { review } = await api.post<{ review: Review }>(`/products/${productId}/reviews`, v);
    setList((l) => [review, ...l]);
  }, [productId]);
  const dist = useMemo(() => [5, 4, 3, 2, 1].map((star) => ({ star, count: list.filter((r) => r.rating === star).length })), [list]);
  return { list, dist, loading, add };
}
