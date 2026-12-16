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
    onSuccess: (checkout) => {
      window.sessionStorage.setItem(`service-request-email:${checkout.reference}`, form.email.trim());
      setSelectedService(null);
      setForm(EMPTY_FORM);
      if (checkout.paymentProvider === 'paystack') {
        if (!checkout.authorizationUrl) {
          toast({ title: 'Checkout unavailable', message: 'Paystack did not return a checkout link.', variant: 'danger' });
          return;
        }
        window.location.assign(checkout.authorizationUrl);
        return;
      }
      navigate(`${ROUTES.SERVICE_REQUEST_TRACK}?reference=${encodeURIComponent(checkout.reference)}`);
      toast({ title: 'M-Pesa prompt sent', message: 'Approve the payment request on your phone.', variant: 'success' });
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
    <section className="bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">Services</h1>
            <p className="mt-2 max-w-2xl text-text-muted">
              Browse services available at Giskills.
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate(ROUTES.SERVICE_REQUEST_TRACK)}>
            Track a request
          </Button>
        </div>

        {isLoading && <div className="flex justify-center py-16"><Spinner size="lg" /></div>}
        {isError && (
          <Alert variant="danger" title="Services could not be loaded">
            {error instanceof Error ? error.message : 'Please try again later.'}
          </Alert>
        )}
        {catalog?.items.length === 0 && <EmptyState title="No services are available yet" description="Please check back soon." />}
        {!!catalog?.items.length && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.items.map((service) => {
              const isHourly = service.pricingType === 'hourly';
              const estimatedUsdCents = isHourly
                ? Math.round(service.priceUsdCents * (service.estimatedHours || 0))
                : service.priceUsdCents;
              const kesCents = Math.round((estimatedUsdCents / 100) * catalog.exchangeRateUsdToKes) * 100;
              return (
                <Card key={service._id} className="flex flex-col">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <Badge variant={service.scope === 'global' ? 'info' : 'default'}>
                      {service.scope === 'global' ? 'Global' : 'Local'}
                    </Badge>
                    <span className="text-right text-lg font-bold text-accent">
                      {isHourly ? `${formatMoney(service.priceUsdCents, 'USD')}/hour` : formatMoney(service.priceUsdCents, 'USD')}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-text">{service.name}</h2>
                  <p className="mt-2 flex-1 whitespace-pre-line text-sm text-text-muted">{service.description || 'Request this service from our team.'}</p>
                  {isHourly && (
                    <p className="mt-3 text-xs text-text-muted">
                      Estimated {service.estimatedHours} hours · total {formatMoney(estimatedUsdCents, 'USD')}
                    </p>
                  )}
                  {catalog.exchangeRateUsdToKes > 0 && (
                    <p className="mt-3 text-xs text-text-muted">Kenya estimate: {formatMoney(kesCents, 'KES')}</p>
                  )}
                  <Button className="mt-5 w-full" onClick={() => openRequest(service)}>Request service</Button>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={!!selectedService} onClose={() => setSelectedService(null)} title={`Request ${selectedService?.name || 'service'}`}>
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
          {formError && <Alert variant="danger" title="Could not start request">{formError}</Alert>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setSelectedService(null)}>Cancel</Button>
            <Button type="submit" loading={createRequestMutation.isPending}>Continue to payment</Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
