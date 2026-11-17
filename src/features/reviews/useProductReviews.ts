import { useMemo } from 'react';
import { seedReviews } from '@/data/reviews';
import { useReviewStore } from '@/store/reviewStore';
export function useProductReviews(productId: string) {
  const mine = useReviewStore((s) => s.userReviews);
  return useMemo(() => {
    const list = [...mine.filter((r) => r.productId === productId), ...seedReviews.filter((r) => r.productId === productId)].sort((a, b) => b.date.localeCompare(a.date));
    return { list, dist: [5, 4, 3, 2, 1].map((star) => ({ star, count: list.filter((r) => r.rating === star).length })) };
  }, [mine, productId]);
}
