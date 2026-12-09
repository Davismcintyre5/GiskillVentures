import { useSchool } from '@/hooks/useSchool';

export const Gallery = () => {
  const { school } = useSchool();
  // Real gallery images would come from a Media model (deferred) or School field

  return (
    <section className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-3 text-center text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Our hubs
        </h2>
        <p className="mb-10 text-center text-sm text-text-muted">
          Training in Kisii and Nyamira counties.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(school?.hubs || []).map((hub, i) => (
            <div key={i} className="rounded-lg border border-border bg-surface-muted p-6">
              <h3 className="mb-1 text-base font-semibold text-text">{hub.name}</h3>
              <p className="text-sm text-text-muted">{hub.address}</p>
              {hub.phone && <p className="mt-2 text-sm text-text-muted">{hub.phone}</p>}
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