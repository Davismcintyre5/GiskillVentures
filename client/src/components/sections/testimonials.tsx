import { useQuery } from '@tanstack/react-query';
import { fetchSchool } from '@/api/public/school';
// Placeholder testimonials — real testimonials would come from a Testimonial model (deferred)
const TESTIMONIALS = [
  { name: 'Amina M.', role: 'Cloud Bookkeeping Specialist', quote: 'The training was practical and led directly to a paying client.' },
  { name: 'Brian K.', role: 'Web Developer', quote: 'I went from zero to building real websites for clients in 8 weeks.' },
  { name: 'Christine W.', role: 'English Tutor', quote: 'The hub gave me a professional setup to tutor international students.' },
];

export const Testimonials = () => {
  return (
    <section className="bg-surface-muted py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-12 text-center text-3xl font-bold tracking-tight text-text sm:text-4xl">
          What our trainees say
        </h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="rounded-lg border border-border bg-surface p-6">
              <p className="mb-4 text-sm italic text-text">"{t.quote}"</p>
              <p className="text-sm font-semibold text-text">{t.name}</p>
              <p className="text-xs text-text-muted">{t.role}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;