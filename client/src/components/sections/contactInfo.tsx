import { useSchool } from '@/hooks/useSchool';

export const ContactInfo = () => {
  const { school } = useSchool();

  return (
    <section className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-10 text-center text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Get in touch
        </h2>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface-muted p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">Email</h3>
            {school?.email ? (
              <a href={`mailto:${school.email}`} className="text-text hover:text-accent">
                {school.email}
              </a>
            ) : (
              <p className="text-sm text-text-muted">—</p>
            )}
          </div>
          <div className="rounded-lg border border-border bg-surface-muted p-6">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">Phone</h3>
            {school?.phone ? (
              <a href={`tel:${school.phone.replace(/\s+/g, '')}`} className="text-text hover:text-accent">
                {school.phone}
              </a>
            ) : (
              <p className="text-sm text-text-muted">—</p>
            )}
          </div>
          {school?.address && (
            <div className="rounded-lg border border-border bg-surface-muted p-6 sm:col-span-2">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-accent">Location</h3>
              <p className="text-sm text-text">{school.address}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ContactInfo;