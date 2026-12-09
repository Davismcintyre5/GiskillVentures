import { useSchool } from '@/hooks/useSchool';

export const About = () => {
  const { school } = useSchool();

  return (
    <section className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="mb-4 text-3xl font-bold tracking-tight text-text sm:text-4xl">
              About us
            </h2>
            {school?.description && (
              <p className="mb-4 text-base text-text-muted">{school.description}</p>
            )}
            {school?.mission && (
              <div className="mt-6">
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-accent">
                  Our Mission
                </h3>
                <p className="text-sm text-text-muted">{school.mission}</p>
              </div>
            )}
            {school?.vision && (
              <div className="mt-4">
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-accent">
                  Our Vision
                </h3>
                <p className="text-sm text-text-muted">{school.vision}</p>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-border bg-surface-muted p-8">
            <p className="text-sm text-text-muted">
              {school?.address && (
                <>
                  <strong className="text-text">Location:</strong> {school.address}
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;