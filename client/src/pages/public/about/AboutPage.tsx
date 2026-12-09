import About from '@/components/sections/about';
import Gallery from '@/components/sections/gallery';
import CTABanner from '@/components/sections/ctaBanner';
import ClientInfo from '@/components/sections/clientInfo';

export default function AboutPage() {
  return (
    <>
      <About />
      <ClientInfo />
      <Gallery />
      <CTABanner />
    </>
  );
}