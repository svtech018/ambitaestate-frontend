import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { reviewService } from '../services/api';
import type { Review } from '../types';

export default function FloatingReviewsCarousel() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);

  useEffect(() => {
    reviewService
      .getHomepageReviews()
      .then((data) => {
        setReviews(data.filter((r) => r.reviewType === 'TEXT'));
      })
      .catch(() => {
        setReviews([]);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || reviews.length === 0) return null;

  return (
    <>
      {/* Expanded Review Modal */}
      {selectedReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedReview(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-8 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold text-stone-900">{selectedReview.reviewerName}</h2>
                {selectedReview.reviewerRole && (
                  <p className="mt-1 text-sm text-stone-500">{selectedReview.reviewerRole}</p>
                )}
              </div>
              <button
                onClick={() => setSelectedReview(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-stone-600 hover:bg-stone-200 transition-colors"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Stars */}
            {selectedReview.rating && (
              <div className="mb-4 flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <svg
                    key={i}
                    className={`h-5 w-5 ${
                      i < selectedReview.rating! ? 'text-amber-400' : 'text-stone-200'
                    }`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
            )}

            {/* Full review text */}
            <blockquote className="mt-6 font-serif text-lg leading-relaxed text-stone-700 border-l-4 border-primary-500 pl-6">
              &ldquo;{selectedReview.reviewText}&rdquo;
            </blockquote>
          </motion.div>
        </div>
      )}

      {/* Floating Reviews Carousel */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-primary-500 to-primary-400 px-6 py-4 shadow-2xl">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-widest text-white/90">
            ⭐ Recent Reviews
          </p>
          
          {/* Horizontal Scroll Container */}
          <div className="flex gap-4 overflow-x-auto pb-2 [-webkit-mask-image:linear-gradient(90deg,transparent,black_50px,black_calc(100%-50px),transparent)] mask-image-linear-gradient">
            {reviews.map((review, idx) => (
              <motion.button
                key={review.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                onClick={() => setSelectedReview(review)}
                className="group shrink-0 w-80 rounded-xl bg-white p-4 shadow-lg hover:shadow-xl transition-all cursor-pointer hover:scale-105 text-left"
              >
                {/* Stars */}
                {review.rating && (
                  <div className="flex gap-0.5 mb-2">
                    {[...Array(5)].map((_, i) => (
                      <svg
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < review.rating! ? 'text-amber-400' : 'text-stone-200'
                        }`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                )}

                {/* Review text */}
                <p className="text-sm leading-relaxed text-stone-700 line-clamp-2">
                  &ldquo;{review.reviewText}&rdquo;
                </p>

                {/* Name and role */}
                <div className="mt-3 pt-3 border-t border-stone-100">
                  <p className="truncate font-semibold text-xs text-stone-900">{review.reviewerName}</p>
                  {review.reviewerRole && (
                    <p className="truncate text-xs text-stone-500">{review.reviewerRole}</p>
                  )}
                </div>

                {/* Expand indicator */}
                <div className="mt-2 flex items-center gap-1 text-xs font-medium text-primary-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Read more</span>
                  <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
