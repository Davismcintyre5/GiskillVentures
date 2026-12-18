import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { submitContact } from '@/api/public/contact';
import { FormField, Input, Textarea, Button, Alert } from '@/components/ui';
import ContactInfo from '@/components/sections/contactInfo';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';

const schema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
  message: z.string().min(5, 'Message is required'),
});

type FormValues = z.infer<typeof schema>;

export default function ContactPage() {
  const [searchParams] = useSearchParams();
  const isStudyAbroad = searchParams.get('source') === 'study-abroad';
  const { toast } = useToast();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: (values: FormValues) => submitContact({
      ...values,
      source: isStudyAbroad ? 'study_abroad' : 'general',
    }),
    onSuccess: () => {
      toast({ title: 'Message sent', variant: 'success' });
      form.reset();
    },
    onError: (err) => {
      toast({ title: 'Failed to send', message: errorMessage(err), variant: 'danger' });
    },
  });

  const onSubmit = form.handleSubmit((values) => mutation.mutate(values));

  return (
    <>
      <section className="bg-surface-muted">
        <div className="relative overflow-hidden bg-primary text-primary-fg">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.18),_transparent_38%),radial-gradient(circle_at_bottom_left,_rgba(255,255,255,0.08),_transparent_32%)]" />
          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-widest text-primary-fg/60">
                {isStudyAbroad ? 'Study abroad support' : 'Contact us'}
              </p>
              <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                {isStudyAbroad ? 'Let us plan your next step' : 'How can we help?'}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-primary-fg/75 sm:text-lg">
                {isStudyAbroad
                  ? 'Tell us about your study-abroad or visa goals and our team will contact you.'
                  : "Send us a message and we'll get back to you as soon as possible."}
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:items-start">
            <div className="rounded-2xl bg-primary p-6 text-primary-fg shadow-sm sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-widest text-primary-fg/60">Before you send</p>
              <h2 className="mt-3 text-2xl font-bold">
                {isStudyAbroad ? 'Share your goals clearly' : 'Tell us what you need'}
              </h2>
              <p className="mt-4 text-sm leading-7 text-primary-fg/75">
                {isStudyAbroad
                  ? 'Include your preferred destination, study level, timeline, or any questions about admissions and visas.'
                  : 'Include enough detail for our team to understand your request and respond efficiently.'}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
              {mutation.isError && (
                <Alert variant="danger" title="Failed to send" className="mb-6">
                  {errorMessage(mutation.error)}
                </Alert>
              )}

              <form onSubmit={onSubmit} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField label="Name" htmlFor="name" error={form.formState.errors.name?.message} required>
                    <Input id="name" placeholder="Your full name" {...form.register('name')} invalid={!!form.formState.errors.name} />
                  </FormField>

                  <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message} required>
                    <Input id="email" type="email" placeholder="you@example.com" {...form.register('email')} invalid={!!form.formState.errors.email} />
                  </FormField>
                </div>

                <FormField label="Phone" htmlFor="phone">
                  <Input id="phone" type="tel" placeholder="Your phone number" {...form.register('phone')} />
                </FormField>

                <FormField label="Message" htmlFor="message" error={form.formState.errors.message?.message} required>
                  <Textarea id="message" rows={6} placeholder={isStudyAbroad ? 'Tell us about your destination, course, timeline, or visa question.' : 'How can we help?'} {...form.register('message')} invalid={!!form.formState.errors.message} />
                </FormField>

                <Button type="submit" variant="accent" size="lg" loading={mutation.isPending} className="w-full sm:w-auto">
                  Send message
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>
      <ContactInfo />
    </>
  );
}