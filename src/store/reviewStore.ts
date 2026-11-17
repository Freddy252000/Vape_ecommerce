import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistStorage } from '@/services/storage/storage';
import type { Review } from '@/types';

interface ReviewState {
  userReviews: Review[];
  add: (review: Review) => void;
}

export const useReviewStore = create<ReviewState>()(
  persist(
    (set) => ({
      userReviews: [],
      add: (review) => set((s) => ({ userReviews: [review, ...s.userReviews] })),
    }),
    { name: 'reviews', storage: persistStorage },
  ),
);
