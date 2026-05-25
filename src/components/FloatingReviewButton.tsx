import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface FloatingReviewButtonProps {
  onScrollToReviews?: () => void;
  reviewCount?: number;
}

export default function FloatingReviewButton({ 
  onScrollToReviews, 
  reviewCount = 0 
}: FloatingReviewButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleReviewClick = () => {
    setIsOpen(false);
    if (onScrollToReviews) {
      onScrollToReviews();
    } else {
      // Scroll to reviews section
      const reviewsSection = document.querySelector('[data-reviews-section]');
      if (reviewsSection) {
        reviewsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <>
      {/* Main Floating Button */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 20 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-8 right-8 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary-500 text-white shadow-lg hover:shadow-xl hover:bg-primary-600 transition-all cursor-pointer"
        aria-label="Reviews menu"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        <div className="relative">
          <svg
            className={`h-6 w-6 transition-transform ${isOpen ? 'rotate-45' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>

          {/* Notification badge */}
          {reviewCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-xs font-bold text-white"
            >
              {reviewCount > 99 ? '99+' : reviewCount}
            </motion.span>
          )}
        </div>
      </motion.button>

      {/* Floating Menu Items */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 z-30"
            />

            {/* Menu Items */}
            <div className="fixed bottom-24 right-8 z-40 space-y-3">
              {/* View Reviews */}
              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2 }}
                onClick={handleReviewClick}
                className="flex items-center gap-3 rounded-full bg-white px-5 py-3 shadow-lg hover:shadow-xl transition-all group cursor-pointer"
                whileHover={{ scale: 1.05, x: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="text-sm font-semibold text-stone-900">
                  View Reviews ({reviewCount})
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 group-hover:bg-primary-100 transition-colors">
                  <svg className="h-4 w-4 text-primary-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                </div>
              </motion.button>

              {/* Share Feedback */}
              <motion.a
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2, delay: 0.05 }}
                href="/contact"
                className="flex items-center gap-3 rounded-full bg-white px-5 py-3 shadow-lg hover:shadow-xl transition-all group cursor-pointer"
                whileHover={{ scale: 1.05, x: -5 }}
                whileTap={{ scale: 0.95 }}
              >
                <span className="text-sm font-semibold text-stone-900">
                  Share Feedback
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 group-hover:bg-primary-100 transition-colors">
                  <svg className="h-4 w-4 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
              </motion.a>
            </div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
