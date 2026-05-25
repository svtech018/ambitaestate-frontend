import { useState, useEffect } from 'react';
import HeroSection from '../components/HeroSection';
import AboutSection from '../components/AboutSection';
import FeaturedProperties from '../components/FeaturedProperties';
import ReviewsSection from '../components/ReviewsSection';
import FAQSection from '../components/FAQSection';
import ContactForm from '../components/ContactForm';
import FloatingReviewButton from '../components/FloatingReviewButton';
import { reviewService } from '../services/api';

export default function HomePage() {
  const [reviewCount, setReviewCount] = useState(0);

  useEffect(() => {
    reviewService
      .getHomepageReviews()
      .then((reviews) => setReviewCount(reviews.length))
      .catch(() => setReviewCount(0));
  }, []);

  return (
    <main>
      <HeroSection />
      <AboutSection />
      <FeaturedProperties />
      <ReviewsSection />
      <FAQSection />
      <ContactForm />
      <FloatingReviewButton reviewCount={reviewCount} />
    </main>
  );
}
