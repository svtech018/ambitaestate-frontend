import HeroSection from '../components/HeroSection';
import AboutSection from '../components/AboutSection';
import FeaturedProperties from '../components/FeaturedProperties';
import ReviewsSection from '../components/ReviewsSection';
import FAQSection from '../components/FAQSection';
import ContactForm from '../components/ContactForm';
import FloatingReviewsCarousel from '../components/FloatingReviewButton';

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <AboutSection />
      <FeaturedProperties />
      <ReviewsSection />
      <FAQSection />
      <ContactForm />
      <FloatingReviewsCarousel />
    </main>
  );
}
