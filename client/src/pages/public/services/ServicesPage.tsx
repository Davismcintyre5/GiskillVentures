import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Alert, Badge, Button, Card, FormField, Input, Modal, Select, Spinner, Textarea, EmptyState } from '@/components/ui';
import { createPublicServiceRequest, listPublicServices } from '@/api/public/services';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney } from '@/utils/formatMoney';
import { QUERY_KEYS, ROUTES } from '@/utils/constants';
import type { PublicService } from '@/types/services';

const COUNTRY_OPTIONS = [
  { value: 'Kenya', label: 'Kenya' },
  { value: 'Uganda', label: 'Uganda' },
  { value: 'Tanzania', label: 'Tanzania' },
  { value: 'Rwanda', label: 'Rwanda' },
  { value: 'Nigeria', label: 'Nigeria' },
  { value: 'South Africa', label: 'South Africa' },
  { value: 'United States', label: 'United States' },
  { value: 'United Kingdom', label: 'United Kingdom' },
  { value: 'Canada', label: 'Canada' },
  { value: 'Other', label: 'Other country' },
];

type RequestForm = {
  name: string;
  email: string;
  phone: string;
  country: string;
  otherCountry: string;
  details: string;
  requestUrl: string;
  attachments: File[];
};

const MAX_FILES = 10;
const MAX_FILE_SIZE = 25 * 1024 * 1024;

const EMPTY_FORM: RequestForm = {
  name: '',
  email: '',
  phone: '',
  country: '',
  otherCountry: '',
  details: '',
  requestUrl: '',
  attachments: [],
};

export default function ServicesPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedService, setSelectedService] = useState<PublicService | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const { data, isLoading, isError, error } = useQuery({
    queryKey: QUERY_KEYS.SERVICES,
    queryFn: listPublicServices,
  });

  const createRequestMutation = useMutation({
    mutationFn: createPublicServiceRequest,
    onSuccess: (request) => {
      window.sessionStorage.setItem(`service-request-email:${request.reference}`, form.email.trim());
      setSelectedService(null);
      setForm(EMPTY_FORM);
      navigate(`${ROUTES.SERVICE_REQUEST_TRACK}?reference=${encodeURIComponent(request.reference)}`);
      toast({
        title: 'Service request submitted',
        message: 'Payment will be requested after your request is assigned.',
        variant: 'success',
      });
    },
    onError: (requestError: unknown) => setFormError(errorMessage(requestError)),
  });

  const openRequest = (service: PublicService) => {
    setForm(EMPTY_FORM);
    setFormError('');
    setSelectedService(service);
  };

  const submitRequest = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedService) return;
    const country = form.country === 'Other' ? form.otherCountry.trim() : form.country;
    if (!country) {
      setFormError('Choose or enter your country.');
      return;
    }
    setFormError('');
    createRequestMutation.mutate({
      serviceId: selectedService._id,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      country,
      details: form.details.trim(),
      requestUrl: form.requestUrl.trim(),
      attachments: form.attachments,
    });
  };

  const catalog = data;

  return (
    <section className="bg-surface-muted">
      <div className="relative overflow-hidden bg-primary text-primary-fg">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(255,255,255,0.16),_transparent_38%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <Badge variant="info" className="border-primary-fg/20 bg-primary-fg/10 text-primary-fg">
              Practical support, delivered remotely
            </Badge>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Professional services, built around your goals.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-primary-fg/75 sm:text-lg">
              Choose a service, share your requirements, and let our team match you with the right specialist.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                variant="accent"
                size="lg"
                className="w-full sm:w-auto"
                onClick={() => document.getElementById('service-catalog')?.scrollIntoView({ behavior: 'smooth' })}
              >
                Explore services
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full border-primary-fg/30 text-primary-fg hover:bg-primary-fg/10 sm:w-auto"
                onClick={() => navigate(ROUTES.SERVICE_REQUEST_TRACK)}
              >
                Track a request
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:grid-cols-3 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent">1</span>
            <div><p className="font-semibold text-text">Choose a service</p><p className="text-sm text-text-muted">Find the support you need.</p></div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent">2</span>
            <div><p className="font-semibold text-text">Share requirements</p><p className="text-sm text-text-muted">Add details and files.</p></div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent">3</span>
            <div><p className="font-semibold text-text">Track your request</p><p className="text-sm text-text-muted">Follow progress from assignment to delivery.</p></div>
          </div>
        </div>

        <div id="service-catalog" className="scroll-mt-24 pt-14">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-accent">Service catalog</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-text">Choose the right service</h2>
              <p className="mt-2 max-w-2xl text-text-muted">Transparent pricing, clear requirements, and a simple request process.</p>
            </div>
          </div>

          {isLoading && <div className="flex justify-center py-16"><Spinner size="lg" /></div>}
          {isError && (
            <Alert variant="danger" title="Services could not be loaded">
              {error instanceof Error ? error.message : 'Please try again later.'}
            </Alert>
          )}
          {catalog?.items.length === 0 && <EmptyState title="No services are available yet" description="Please check back soon." />}
          {!!catalog?.items.length && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {catalog.items.map((service) => {
                const isHourly = service.pricingType === 'hourly';
                const estimatedUsdCents = isHourly
                  ? Math.round(service.priceUsdCents * (service.estimatedHours || 0))
                  : service.priceUsdCents;
                const kesCents = Math.round((estimatedUsdCents / 100) * catalog.exchangeRateUsdToKes) * 100;
                return (
                  <Card key={service._id} className="group flex flex-col overflow-hidden rounded-2xl p-0 transition duration-300 hover:-translate-y-1 hover:shadow-lg">
                    <div className="h-1.5 bg-gradient-to-r from-accent via-primary to-accent" />
                    <div className="flex flex-1 flex-col p-6">
                      <div className="mb-5 flex items-start justify-between gap-4">
                        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10 text-accent">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
                            <path d="M12 2 3 7l9 5 9-5-9-5Z" /><path d="m3 12 9 5 9-5" /><path d="m3 17 9 5 9-5" />
                          </svg>
                        </span>
                        <Badge variant={service.scope === 'global' ? 'info' : 'default'}>
                          {service.scope === 'global' ? 'Global' : 'Local'}
                        </Badge>
                      </div>
                      <h3 className="text-xl font-bold text-text">{service.name}</h3>
                      <p className="mt-3 flex-1 whitespace-pre-line text-sm leading-6 text-text-muted">
                        {service.description || 'Request this service from our team.'}
                      </p>
                      {isHourly && (
                        <p className="mt-4 rounded-lg bg-surface-muted px-3 py-2 text-xs text-text-muted">
                          Estimated {service.estimatedHours} hours · total {formatMoney(estimatedUsdCents, 'USD')}
                        </p>
                      )}
                      <div className="mt-5 border-t border-border pt-5">
                        <p className="text-xs uppercase tracking-wide text-text-muted">{isHourly ? 'Hourly rate' : 'Starting price'}</p>
                        <p className="mt-1 text-2xl font-bold text-accent">
                          {isHourly ? `${formatMoney(service.priceUsdCents, 'USD')}/hour` : formatMoney(service.priceUsdCents, 'USD')}
                        </p>
                        {catalog.exchangeRateUsdToKes > 0 && (
                          <p className="mt-1 text-xs text-text-muted">Kenya estimate: {formatMoney(kesCents, 'KES')}</p>
                        )}
                      </div>
                      <Button className="mt-5 w-full" onClick={() => openRequest(service)}>Request this service</Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal open={!!selectedService} onClose={() => setSelectedService(null)} title={`Request ${selectedService?.name || 'service'}`} size="lg">
        <form className="space-y-4" onSubmit={submitRequest}>
          <p className="text-sm text-text-muted">
            {selectedService?.pricingType === 'hourly'
              ? <>Rate: <strong className="text-text">{formatMoney(selectedService.priceUsdCents, 'USD')}/hour</strong>; estimated {selectedService.estimatedHours} hours, total <strong className="text-text">{formatMoney(Math.round(selectedService.priceUsdCents * (selectedService.estimatedHours || 0)), 'USD')}</strong>.</>
              : <>Price: <strong className="text-text">{selectedService ? formatMoney(selectedService.priceUsdCents, 'USD') : ''}</strong>.</>}
          </p>
          <FormField label="Full name" required>
            <Input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </FormField>
          <FormField label="Email" required>
            <Input required type="email" maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </FormField>
          <FormField label="Country" required>
            <Select
              required
              options={COUNTRY_OPTIONS}
              placeholder="Choose your country"
              value={form.country}
              onChange={(event) => setForm({ ...form, country: event.target.value })}
            />
          </FormField>
          {form.country === 'Other' && (
            <FormField label="Enter your country" required>
              <Input required value={form.otherCountry} onChange={(event) => setForm({ ...form, otherCountry: event.target.value })} />
            </FormField>
          )}
          <FormField label={form.country === 'Kenya' ? 'M-Pesa phone number' : 'Phone number'}>
            <Input
              type="tel"
              required={form.country === 'Kenya'}
              maxLength={32}
              placeholder={form.country === 'Kenya' ? 'e.g. 0712 345 678' : ''}
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </FormField>
          <FormField label="What do you need?" required>
            <Textarea required minLength={3} maxLength={4000} value={form.details} onChange={(event) => setForm({ ...form, details: event.target.value })} />
          </FormField>
          <FormField label="Reference link (optional; HTTPS)">
            <Input
              type="url"
              placeholder="https://"
              value={form.requestUrl}
              onChange={(event) => setForm({ ...form, requestUrl: event.target.value })}
            />
          </FormField>
          <FormField label="Attach files (optional; any file type, up to 10 files, 25 MB each)">
            <input
              className="block w-full text-sm text-text"
              type="file"
              multiple
              onChange={(event) => {
                const files = Array.from(event.currentTarget.files || []);
                if (files.length > MAX_FILES) {
                  setFormError(`Choose no more than ${MAX_FILES} files.`);
                  event.currentTarget.value = '';
                  return;
                }
                const oversized = files.find((file) => file.size > MAX_FILE_SIZE);
                if (oversized) {
                  setFormError(`${oversized.name} exceeds the 25 MB file limit.`);
                  event.currentTarget.value = '';
                  return;
                }
                setFormError('');
                setForm({ ...form, attachments: files });
              }}
            />
          </FormField>
          {form.attachments.length > 0 && (
            <ul className="space-y-1 text-xs text-text-muted">
              {form.attachments.map((file) => <li key={`${file.name}-${file.lastModified}`}>{file.name}</li>)}
            </ul>
          )}
          <p className="text-sm text-text-muted">
            No payment is required now. After your request is assigned, we will email you a payment link and you can pay from the tracking page.
          </p>
          {formError && <Alert variant="danger" title="Could not submit request">{formError}</Alert>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setSelectedService(null)}>Cancel</Button>
            <Button type="submit" loading={createRequestMutation.isPending}>Submit request</Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
