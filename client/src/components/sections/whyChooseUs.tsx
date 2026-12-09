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
        <div className="mb-12 text-center">
          <h2 className="mb-3 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Why choose {school?.shortName || 'us'}
          </h2>
          <p className="text-base text-text-muted">
            A path from learning to earning.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-lg border border-border bg-surface-muted p-6">
              <p className="mb-3 text-3xl">{f.icon}</p>
              <h3 className="mb-2 text-base font-semibold text-text">{f.title}</h3>
              <p className="text-sm text-text-muted">{f.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;