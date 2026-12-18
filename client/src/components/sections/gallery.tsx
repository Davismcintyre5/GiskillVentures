import { useSchool } from '@/hooks/useSchool';

export const Gallery = () => {
  const { school } = useSchool();
  // Real gallery images would come from a Media model (deferred) or School field

  return (
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Where we train</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">Our learning hubs</h2>
          <p className="mt-3 text-sm text-text-muted">Training in Kisii and Nyamira counties.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(school?.hubs || []).map((hub, i) => (
            <div key={i} className="rounded-xl border border-border bg-surface-muted p-6 transition hover:border-accent/40 hover:shadow-md">
              <div className="mb-4 h-1 w-10 rounded-full bg-accent" />
              <h3 className="mb-2 text-lg font-bold text-text">{hub.name}</h3>
              <p className="text-sm leading-6 text-text-muted">{hub.address}</p>
              {hub.phone && <p className="mt-3 text-sm font-medium text-accent">{hub.phone}</p>}
            </div>
          ))}
          {(!school?.hubs || school.hubs.length === 0) && (
            <p className="col-span-full text-center text-sm text-text-muted">
              Hub information coming soon.
            </p>
          )}
        </div>
      </div>
    </section>
  );
};

export default Gallery;