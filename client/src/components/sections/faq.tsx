import { Accordion } from '@/components/ui';

const FAQ_ITEMS = [
  {
    title: 'Who can apply?',
    content: 'Any motivated youth, student, graduate or career-switcher with basic computer literacy.',
  },
  {
    title: 'How long are the courses?',
    content: 'Most courses run 4 to 8 weeks, followed by remote work placements.',
  },
  {
    title: 'Do I need a degree?',
    content: 'No. We open access to anyone with the aptitude and motivation.',
  },
  {
    title: 'How does the revenue split work?',
    content: 'When you deliver paid client work, 50% goes to you and 50% to the hub.',
  },
  {
    title: 'Will I get a certificate?',
    content: 'Yes — a digital certificate with a verifiable ID after you pass assessments.',
  },
];

export const FAQ = () => {
  return (
    <section className="bg-surface py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Need to know</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-text sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-sm text-text-muted">Quick answers to help you choose your next step.</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface-muted p-3 shadow-sm sm:p-5">
          <Accordion
            items={FAQ_ITEMS}
            className="overflow-hidden rounded-xl border-border bg-surface shadow-sm"
          />
        </div>
      </div>
    </section>
  );
};

export default FAQ;