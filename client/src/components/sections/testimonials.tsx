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
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Trainee stories</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            What our trainees say
          </h2>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="rounded-xl border border-border bg-surface p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-accent/40 hover:shadow-lg">
              <div className="mb-4 text-4xl font-serif leading-none text-accent">"</div>
              <p className="mb-6 text-base leading-7 text-text">{t.quote}</p>
              <div className="border-t border-border pt-4">
                <p className="text-sm font-bold text-text">{t.name}</p>
              </div>
              <p className="text-xs text-text-muted">{t.role}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;