import Hero from '@/components/sections/hero';
import CoursesPreview from '@/components/sections/coursesPreview';
import WhyChooseUs from '@/components/sections/whyChooseUs';
import Testimonials from '@/components/sections/testimonials';
import FAQ from '@/components/sections/faq';
import CTABanner from '@/components/sections/ctaBanner';

export default function HomePage() {
  return (
    <>
      <Hero />
      {/* <Stats /> — removed */}
      <CoursesPreview />
      <WhyChooseUs />
      <Testimonials />
      <FAQ />
      <CTABanner />
    </>
  );
}