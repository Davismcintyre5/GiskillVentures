import { useSchool } from '@/hooks/useSchool';

const FEATURES = [
  { icon: '🎯', title: 'Practical training', description: 'Hands-on lessons focused on real-world skills.' },
  { icon: '🌍', title: 'Global opportunities', description: 'Connect to paying clients worldwide from your community.' },
  { icon: '🏆', title: 'Certification', description: 'Get certified and unlock live client work.' },
  { icon: '👥', title: 'Expert trainers', description: 'Learn from practitioners with real experience.' },
];

export const WhyChooseUs = () => {
  const { school } = useSchool();

  return (
    <section className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Built for growth</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Why choose {school?.shortName || 'us'}
          </h2>
          <p className="mt-3 text-base text-text-muted">
            A path from learning to earning.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, index) => (
            <div key={f.title} className="group relative overflow-hidden rounded-xl border border-border bg-surface-muted p-6 transition duration-200 hover:-translate-y-1 hover:border-accent/40 hover:shadow-lg">
              <div className="absolute right-4 top-3 text-5xl font-bold text-accent/[0.06]">
                {String(index + 1).padStart(2, '0')}
              </div>
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-2xl">
                {f.icon}
              </div>
              <h3 className="mb-2 text-lg font-bold text-text">{f.title}</h3>
              <p className="text-sm leading-6 text-text-muted">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;