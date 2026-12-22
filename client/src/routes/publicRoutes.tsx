import { lazy, Suspense, useContext } from 'react';
import { Route } from 'react-router-dom';
import { Alert, Spinner } from '@/components/ui';
import { MaintenanceContext } from '@/context/MaintenanceContext';
import PublicLayout from '@/layouts/public/publicLayout';
import HomePage from '@/pages/public/home/HomePage';
import AboutPage from '@/pages/public/about/AboutPage';
import CoursesPage from '@/pages/public/courses/CoursesPage';
import CourseDetailPage from '@/pages/public/courses/CourseDetailPage';
import StudyAbroadPage from '@/pages/public/studyAbroad/StudyAbroadPage';
import ApplyPage from '@/pages/public/apply/ApplyPage';
import ContactPage from '@/pages/public/contact/ContactPage';
import LegalPage from '@/pages/public/legal/LegalPage';
import LoginChooserPage from '@/pages/public/login/LoginChooserPage';
import NotFoundPage from '@/pages/public/notFound/NotFoundPage';
import UnauthorizedPage from '@/pages/public/unauthorized/UnauthorizedPage';
import OfferLetterPage from '@/pages/public/offerLetter/OfferLetterPage';
import AdmissionLetterPage from '@/pages/public/admissionLetter/AdmissionLetterPage';
import AdmitOnlinePage from '@/pages/public/admitOnline/AdmitOnlinePage';
import VerifyCertificatePage from '@/pages/public/verifyCertificate/VerifyCertificatePage';
import ServicesPage from '@/pages/public/services/ServicesPage';
import ServiceRequestStatusPage from '@/pages/public/services/ServiceRequestStatusPage';
import CareerLandingPage from '@/pages/career/CareerLandingPage';
import SponsorPage from '@/pages/public/sponsor/SponsorPage';

const LiveSessionRoomPage = lazy(() => import('@/pages/liveSessions/LiveSessionRoomPage'));

const OnlineAdmissionRoute = () => {
  const { flags } = useContext(MaintenanceContext);

  if (flags?.allowOnlineAdmission === false) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Alert variant="warning" title="Online admission is currently unavailable">
          Please contact the admissions office for assistance.
        </Alert>
      </div>
    );
  }

  return <AdmitOnlinePage />;
};

export const publicRoutes = (
  <Route element={<PublicLayout />}>
    <Route path="/" element={<HomePage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="/sponsor" element={<SponsorPage />} />
    <Route path="/courses" element={<CoursesPage />} />
    <Route path="/courses/:slug" element={<CourseDetailPage />} />
    <Route path="/study-abroad" element={<StudyAbroadPage />} />
    <Route path="/apply" element={<ApplyPage />} />
    <Route path="/contact" element={<ContactPage />} />
    <Route path="/legal/:type" element={<LegalPage />} />
    <Route path="/login" element={<LoginChooserPage />} />
    <Route path="/not-found" element={<NotFoundPage />} />
    <Route path="/unauthorized" element={<UnauthorizedPage />} />
    <Route path="/offer-letter" element={<OfferLetterPage />} />
    <Route path="/admission-letter" element={<AdmissionLetterPage />} />
    <Route path="/admit-online" element={<OnlineAdmissionRoute />} />
    <Route path="/verify" element={<VerifyCertificatePage />} />
    <Route path="/services" element={<ServicesPage />} />
    <Route path="/services/track" element={<ServiceRequestStatusPage />} />
    <Route path="/services/payment/return" element={<ServiceRequestStatusPage />} />
    <Route path="/services/live-sessions/:sessionId" element={
      <Suspense fallback={<div className="flex justify-center py-16"><Spinner size="lg" /></div>}>
        <LiveSessionRoomPage role="customer" />
      </Suspense>
    } />
    <Route path="/career" element={<CareerLandingPage />} />
  </Route>
);