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
    <section className="bg-surface-muted py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <h2 className="mb-10 text-center text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Frequently asked questions
        </h2>
        <Accordion items={FAQ_ITEMS} />
      </div>
    </section>
  );
};

export default FAQ;