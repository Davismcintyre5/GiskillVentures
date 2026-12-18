import { useSchool } from '@/hooks/useSchool';

export const ContactInfo = () => {
  const { school } = useSchool();

  return (
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Direct contact</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">Get in touch</h2>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface-muted p-6 transition hover:border-accent/40 hover:shadow-md">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-accent">Email</p>
            {school?.email ? (
              <a href={`mailto:${school.email}`} className="text-lg font-semibold text-text hover:text-accent">
                {school.email}
              </a>
            ) : (
              <p className="text-sm text-text-muted">—</p>
            )}
          </div>
          <div className="rounded-xl border border-border bg-surface-muted p-6 transition hover:border-accent/40 hover:shadow-md">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-accent">Phone</p>
            {school?.phone ? (
              <a href={`tel:${school.phone.replace(/\s+/g, '')}`} className="text-lg font-semibold text-text hover:text-accent">
                {school.phone}
              </a>
            ) : (
              <p className="text-sm text-text-muted">—</p>
            )}
          </div>
          {school?.address && (
            <div className="rounded-xl border border-border bg-surface-muted p-6 sm:col-span-2">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-accent">Location</p>
              <p className="text-base font-semibold text-text">{school.address}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ContactInfo;