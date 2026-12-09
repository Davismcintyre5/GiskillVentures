import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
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
  const { toast } = useToast();
  const form = useForm<FormValues>({ resolver: zodResolver(schema) });

  const mutation = useMutation({
    mutationFn: submitContact,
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
      <section className="bg-surface py-12 sm:py-16">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <h1 className="mb-3 text-3xl font-bold tracking-tight text-text">Contact us</h1>
          <p className="mb-8 text-base text-text-muted">We'd love to hear from you.</p>

          {mutation.isError && (
            <Alert variant="danger" title="Failed to send" className="mb-6">
              {errorMessage(mutation.error)}
            </Alert>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <FormField label="Name" htmlFor="name" error={form.formState.errors.name?.message} required>
              <Input id="name" {...form.register('name')} invalid={!!form.formState.errors.name} />
            </FormField>

            <FormField label="Email" htmlFor="email" error={form.formState.errors.email?.message} required>
              <Input id="email" type="email" {...form.register('email')} invalid={!!form.formState.errors.email} />
            </FormField>

            <FormField label="Phone" htmlFor="phone">
              <Input id="phone" type="tel" {...form.register('phone')} />
            </FormField>

            <FormField label="Message" htmlFor="message" error={form.formState.errors.message?.message} required>
              <Textarea id="message" rows={5} {...form.register('message')} invalid={!!form.formState.errors.message} />
            </FormField>

            <Button type="submit" variant="accent" size="lg" loading={mutation.isPending}>
              Send message
            </Button>
          </form>
        </div>
      </section>
      <ContactInfo />
    </>
  );
}