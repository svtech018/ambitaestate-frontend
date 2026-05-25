import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { reviewService } from '../services/api';
import type { Review } from '../types';

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([^&?#]+)/
  );
  return match?.[1] ?? null;
}

const CARDS_PER_PAGE = 4;

export default function ReviewsSection() {
  const [textReviews, setTextReviews] = useState<Review[]>([]);
  const [videoReviews, setVideoReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    reviewService
      .getHomepageReviews()
      .then((reviews) => {
        setTextReviews(reviews.filter((r) => r.reviewType === 'TEXT'));
        setVideoReviews(reviews.filter((r) => r.reviewType === 'VIDEO'));
      })
      .catch(() => {
        setTextReviews([]);
        setVideoReviews([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const hasText = textReviews.length > 0;
  const hasVideo = videoReviews.length > 0;
  const totalPages = Math.ceil(textReviews.length / CARDS_PER_PAGE);
  const visibleReviews = textReviews.slice(page * CARDS_PER_PAGE, (page + 1) * CARDS_PER_PAGE);

  if (loading) {
    return (
      <section className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 text-center lg:px-8">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-primary-500" />
        </div>
      </section>
    );
  }

  if (!hasText && !hasVideo) return null;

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

      <section className="bg-white py-16 lg:py-24" data-reviews-section>
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-primary-500">
            Reviews
          </p>
          <h2 className="mt-3 font-serif text-4xl font-bold text-stone-900 sm:text-5xl">
            What our clients say
          </h2>
          <p className="mt-4 text-stone-500">
            Real stories from real people who trusted us with their property journey.
          </p>
        </motion.div>

        {/* Text Reviews Carousel */}
        {hasText && (
          <div className="mt-16">
            <div className="relative flex items-center gap-4">
              {/* Prev Arrow */}
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                aria-label="Previous reviews"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-stone-300 text-stone-500 transition-all hover:border-primary-500 hover:text-primary-600 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              <div className="grid min-w-0 flex-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {visibleReviews.map((review, idx) => (
                  <motion.button
                    key={review.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: idx * 0.07 }}
                    onClick={() => setSelectedReview(review)}
                    className="group overflow-hidden rounded-2xl bg-stone-50 p-6 shadow-md shadow-stone-200/50 transition-all hover:shadow-lg hover:shadow-stone-300/50 cursor-pointer text-left"
                  >
                    {/* Stars */}
                    {review.rating && (
                      <div className="flex gap-1">
                        {[...Array(5)].map((_, i) => (
                          <svg
                            key={i}
                            className={`h-4 w-4 ${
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

                    <blockquote className="mt-4 font-serif text-sm leading-relaxed text-stone-700 line-clamp-4">
                      &ldquo;{review.reviewText}&rdquo;
                    </blockquote>

                    <div className="mt-4 flex items-center gap-3 border-t border-stone-200 pt-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
                        {review.reviewerName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-stone-900 text-sm">{review.reviewerName}</p>
                        {review.reviewerRole && (
                          <p className="truncate text-xs text-stone-500">{review.reviewerRole}</p>
                        )}
                      </div>
                    </div>

                    {/* Expand indicator */}
                    <div className="mt-4 flex items-center gap-2 text-xs font-medium text-primary-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>Read full review</span>
                      <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </motion.button>
                ))}
              </div>

              {/* Next Arrow */}
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                aria-label="Next reviews"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-stone-300 text-stone-500 transition-all hover:border-primary-500 hover:text-primary-600 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            {/* Page dots */}
            {totalPages > 1 && (
              <div className="mt-6 flex justify-center gap-2">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPage(i)}
                    aria-label={`Go to page ${i + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      i === page ? 'w-6 bg-primary-500' : 'w-2 bg-stone-300 hover:bg-stone-400'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* YouTube Video Reviews */}
        {hasVideo && (
          <div className={hasText ? 'mt-20' : 'mt-16'}>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mb-10 text-center"
            >
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-primary-500">
                Video Reviews
              </p>
              <h3 className="mt-2 font-serif text-3xl font-bold text-stone-900">
                See what they have to say
              </h3>
            </motion.div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {videoReviews.map((review) => {
                const videoId = review.youtubeUrl ? extractYouTubeId(review.youtubeUrl) : null;
                if (!videoId) return null;
                return (
                  <motion.div
                    key={review.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4 }}
                    className="group overflow-hidden rounded-2xl bg-stone-50 shadow-md shadow-stone-200/50 transition-shadow hover:shadow-lg"
                  >
                    <div className="aspect-[9/16] w-full sm:aspect-video">
                      <iframe
                        src={`https://www.youtube.com/embed/${videoId}`}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        title={`Review by ${review.reviewerName}`}
                      />
                    </div>
                    <div className="p-4">
                      <p className="font-semibold text-stone-900">{review.reviewerName}</p>
                      {review.reviewerRole && (
                        <p className="text-sm text-stone-500">{review.reviewerRole}</p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        {/* View All Reviews Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-16 flex justify-center"
        >
          <Link
            to="/reviews"
            className="inline-flex items-center gap-2 rounded-full bg-primary-500 px-8 py-4 text-sm font-semibold text-white transition-all hover:bg-primary-600 hover:shadow-lg"
          >
            <span>View All Reviews</span>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </motion.div>
      </div>
    </section>
    </>
  );
}
