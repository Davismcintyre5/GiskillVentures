import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  FormField,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import { useSchool } from '@/hooks/useSchool';
import { fetchPaymentMethods } from '@/api/public/paymentMethods';
import {
  createPublicSponsorship,
  getPublicSponsorshipStatus,
  type SponsorshipCheckout,
} from '@/api/public/sponsorships';
import { formatMoney } from '@/utils/formatMoney';
import { errorMessage } from '@/utils/errorMessage';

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

export default function SponsorPage() {
  const [searchParams] = useSearchParams();
  const { school } = useSchool();
  const packages = school?.sponsorPackages || [];
  const requestedIndex = Number(searchParams.get('package') ?? 0);
  const [packageIndex, setPackageIndex] = useState(
    Number.isInteger(requestedIndex) && requestedIndex >= 0 && requestedIndex < packages.length ? requestedIndex : 0,
  );
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    country: '',
    otherCountry: '',
    amountCents: 0,
    notes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<'mpesa' | 'bank' | 'paystack'>('mpesa');
  const [formError, setFormError] = useState('');
  const [checkoutResult, setCheckoutResult] = useState<SponsorshipCheckout | null>(null);

  const { data: paymentMethods = [] } = useQuery({
    queryKey: ['public-payment-methods'],
    queryFn: fetchPaymentMethods,
  });

  useEffect(() => {
    const selected = packages[packageIndex];
    if (selected) {
      setForm((current) => ({ ...current, amountCents: selected.amountCents }));
    }
  }, [packageIndex, packages]);

  const selectedPackage = packages[packageIndex];
  const hasMpesa = paymentMethods.some((method) => method.code === 'mpesa_stk');
  const hasBank = paymentMethods.some((method) => method.code === 'bank');
  const hasPaystack = paymentMethods.some((method) => method.code === 'paystack');
  const country = form.country === 'Other' ? form.otherCountry.trim() : form.country;
  const kenya = country.toLowerCase() === 'kenya';

  useEffect(() => {
    if (kenya) {
      setPaymentMethod(hasMpesa ? 'mpesa' : 'bank');
    } else if (country) {
      setPaymentMethod('paystack');
    }
  }, [country, kenya, hasMpesa]);

  const mutation = useMutation({
    mutationFn: createPublicSponsorship,
    onSuccess: (checkout) => {
      setCheckoutResult(checkout);
      if (checkout.authorizationUrl) {
        window.location.assign(checkout.authorizationUrl);
      }
    },
    onError: (error: unknown) => setFormError(errorMessage(error)),
  });

  useEffect(() => {
    if (!checkoutResult) return;
    if (checkoutResult.sponsorship.status === 'paid') return;
    if (!['mpesa', 'paystack'].includes(checkoutResult.paymentProvider)) return;

    let attempts = 0;
    const interval = window.setInterval(async () => {
      attempts += 1;
      try {
        const status = await getPublicSponsorshipStatus({
          reference: checkoutResult.sponsorship.reference,
          email: checkoutResult.sponsorship.donor.email,
        });
        setCheckoutResult((current) => current
          ? { ...current, sponsorship: status }
          : current);
        if (status.status === 'paid') window.clearInterval(interval);
      } catch {
        // Keep polling; the next attempt can reconcile after a callback delay.
      }
      if (attempts >= 24) window.clearInterval(interval);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [checkoutResult?.sponsorship.reference, checkoutResult?.paymentProvider, checkoutResult?.sponsorship.status]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    if (!selectedPackage) {
      setFormError('Choose a sponsorship package.');
      return;
    }
    if (!country) {
      setFormError('Choose or enter your country.');
      return;
    }
    if (kenya && paymentMethod === 'mpesa' && !hasMpesa) {
      setFormError('M-Pesa is currently unavailable.');
      return;
    }
    if (kenya && paymentMethod === 'bank' && !hasBank) {
      setFormError('Bank transfer is currently unavailable.');
      return;
    }
    if (!kenya && !hasPaystack) {
      setFormError('Paystack is currently unavailable for this country.');
      return;
    }
    if (selectedPackage.minimumContribution && form.amountCents < selectedPackage.amountCents) {
      setFormError(`Minimum contribution is ${formatMoney(selectedPackage.amountCents, 'KES')}.`);
      return;
    }
    if (form.amountCents < 100) {
      setFormError('Enter a valid contribution amount.');
      return;
    }

    mutation.mutate({
      packageId: String(selectedPackage._id || packageIndex),
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      country,
      amountCents: form.amountCents,
      paymentMethod: kenya ? paymentMethod : 'paystack',
      notes: form.notes.trim(),
    });
  };

  if (!packages.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Alert variant="warning" title="Sponsorship unavailable">
          No sponsorship packages are currently published.
        </Alert>
      </div>
    );
  }

  return (
    <section className="bg-surface-muted">
      <div className="relative overflow-hidden bg-primary text-primary-fg">
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <Badge variant="accent" className="bg-primary-fg/10 text-primary-fg">Scholarship sponsorship</Badge>
          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Sponsor a learner</h1>
          <p className="mt-4 max-w-2xl text-primary-fg/75">
            Choose a package, complete secure payment, and help us provide practical training and learning resources.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.55fr_0.45fr] lg:items-start">
          <Card className="p-6 sm:p-8">
            {checkoutResult ? (
              <div className="space-y-5">
                {checkoutResult.sponsorship.status === 'paid' ? (
                  <Alert variant="success" title="Payment confirmed">
                    Your sponsorship payment is confirmed. Reference: <strong>{checkoutResult.sponsorship.reference}</strong>
                  </Alert>
                ) : (
                  <Alert variant="success" title="Sponsorship request created">
                    Reference: <strong>{checkoutResult.sponsorship.reference}</strong>
                  </Alert>
                )}
                {checkoutResult.paymentProvider === 'mpesa' && (
                  <Alert variant="info" title="Complete M-Pesa payment">
                    Check <strong>{checkoutResult.paymentPhone}</strong> and enter your M-Pesa PIN.
                  </Alert>
                )}
                {checkoutResult.paymentProvider === 'bank' && checkoutResult.bankInstructions && (
                  <Alert variant="info" title="Complete your bank transfer">
                    <div className="mt-3 space-y-1 text-sm">
                      <p><strong>Bank:</strong> {checkoutResult.bankInstructions.bankName}</p>
                      <p><strong>Account name:</strong> {checkoutResult.bankInstructions.accountName}</p>
                      <p><strong>Account number:</strong> {checkoutResult.bankInstructions.accountNumber}</p>
                      <p><strong>Branch:</strong> {checkoutResult.bankInstructions.branch}</p>
                      {checkoutResult.bankInstructions.swiftCode && <p><strong>SWIFT:</strong> {checkoutResult.bankInstructions.swiftCode}</p>}
                      <p><strong>Payment reference:</strong> {checkoutResult.sponsorship.reference}</p>
                    </div>
                  </Alert>
                )}
                <div className="rounded-lg border border-border bg-surface-muted p-5">
                  <h2 className="font-semibold text-text">What happens next</h2>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-text-muted">
                    <li>We confirm your payment and record the sponsorship.</li>
                    <li>Our team reviews the allocation and updates you on learner support.</li>
                    <li>Keep your sponsorship reference for communication and confirmation.</li>
                  </ul>
                </div>
              </div>
            ) : (
              <form className="space-y-6" onSubmit={submit}>
                {formError && <Alert variant="danger" title="Unable to continue">{formError}</Alert>}

                <div>
                  <div className="mb-3">
                    <h2 className="text-lg font-bold text-text">Choose your scholarship</h2>
                    <p className="mt-1 text-sm text-text-muted">Select a package to see what your contribution supports.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {packages.map((item, index) => {
                      const selected = packageIndex === index;
                      return (
                        <button
                          key={item._id || `${item.title}-${index}`}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setPackageIndex(index)}
                          className={`group relative overflow-hidden rounded-xl border p-5 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            selected
                              ? 'border-accent bg-accent/5 ring-2 ring-accent/30'
                              : 'border-border bg-surface hover:border-accent/50'
                          }`}
                        >
                          <span className={`absolute inset-x-0 top-0 h-1 ${selected ? 'bg-accent' : 'bg-primary/20 group-hover:bg-accent/60'}`} />
                          <span className="flex items-start justify-between gap-3">
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold uppercase tracking-widest text-accent">
                                Scholarship package {String(index + 1).padStart(2, '0')}
                              </span>
                              <span className="mt-2 block text-lg font-bold text-text">{item.title}</span>
                            </span>
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                              selected ? 'border-accent bg-accent text-accent-fg' : 'border-border text-transparent'
                            }`} aria-hidden="true">
                              ✓
                            </span>
                          </span>
                          <span className="mt-4 block text-2xl font-bold tracking-tight text-text">
                            {item.minimumContribution ? 'From ' : ''}
                            {formatMoney(item.amountCents, 'KES')}
                            {item.minimumContribution ? '+' : ''}
                          </span>
                          <span className="mt-3 block min-h-12 text-sm leading-6 text-text-muted">
                            {item.description}
                          </span>
                          <span className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            selected ? 'bg-accent/10 text-accent' : 'bg-surface-muted text-text-muted'
                          }`}>
                            {selected ? 'Selected package' : 'Select this package'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField label="Full name" required>
                    <Input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
                  </FormField>
                  <FormField label="Email" required>
                    <Input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
                  </FormField>
                  <FormField label="Phone">
                    <Input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
                  </FormField>
                  <FormField label="Country" required>
                    <Select
                      value={form.country}
                      onChange={(event) => setForm({ ...form, country: event.target.value })}
                      options={COUNTRY_OPTIONS}
                      placeholder="Choose country"
                      required
                    />
                  </FormField>
                </div>

                {form.country === 'Other' && (
                  <FormField label="Enter country" required>
                    <Input required value={form.otherCountry} onChange={(event) => setForm({ ...form, otherCountry: event.target.value })} />
                  </FormField>
                )}

                <FormField
                  label="Contribution amount (KES)"
                  hint={selectedPackage?.minimumContribution
                    ? `Minimum contribution: ${formatMoney(selectedPackage.amountCents, 'KES')}`
                    : `Package amount: ${formatMoney(selectedPackage?.amountCents || 0, 'KES')}`}
                >
                  <Input
                    required
                    type="number"
                    min={selectedPackage?.minimumContribution ? selectedPackage.amountCents / 100 : 1}
                    step="0.01"
                    value={form.amountCents / 100}
                    onChange={(event) => setForm({
                      ...form,
                      amountCents: Math.round(Number(event.target.value || 0) * 100),
                    })}
                  />
                </FormField>

                {country && (
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-text">Payment method</p>
                    {kenya ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {hasMpesa && (
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('mpesa')}
                            className={`rounded-lg border p-4 text-left ${paymentMethod === 'mpesa' ? 'border-accent bg-accent/5' : 'border-border bg-surface'}`}
                          >
                            <span className="block font-semibold text-text">M-Pesa</span>
                            <span className="mt-1 block text-xs text-text-muted">Receive an STK payment prompt on your phone.</span>
                          </button>
                        )}
                        {hasBank && (
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('bank')}
                            className={`rounded-lg border p-4 text-left ${paymentMethod === 'bank' ? 'border-accent bg-accent/5' : 'border-border bg-surface'}`}
                          >
                            <span className="block font-semibold text-text">Bank transfer</span>
                            <span className="mt-1 block text-xs text-text-muted">Receive bank details and pay directly.</span>
                          </button>
                        )}
                        {!hasMpesa && !hasBank && (
                          <Alert variant="warning" title="Payment unavailable">
                            No Kenya payment method is currently enabled.
                          </Alert>
                        )}
                      </div>
                    ) : hasPaystack ? (
                      <div className="rounded-lg border border-accent bg-accent/5 p-4">
                        <p className="font-semibold text-text">Paystack</p>
                        <p className="mt-1 text-xs text-text-muted">Continue securely to Paystack checkout.</p>
                      </div>
                    ) : (
                      <Alert variant="warning" title="Payment unavailable">
                        Paystack is not currently enabled.
                      </Alert>
                    )}
                  </div>
                )}

                <FormField label="Notes">
                  <Textarea
                    value={form.notes}
                    onChange={(event) => setForm({ ...form, notes: event.target.value })}
                    placeholder="Add a message or any instructions for the sponsorship team"
                    maxLength={2000}
                  />
                </FormField>

                <Button type="submit" variant="accent" size="lg" loading={mutation.isPending} className="w-full">
                  Continue to payment
                </Button>
              </form>
            )}
          </Card>

          <aside className="space-y-5">
            <Card className="p-5">
              <h2 className="font-semibold text-text">Payment process</h2>
              <ol className="mt-4 space-y-3 text-sm text-text-muted">
                <li><strong className="text-text">1.</strong> Choose package and country.</li>
                <li><strong className="text-text">2.</strong> Enter sponsor details and amount.</li>
                <li><strong className="text-text">3.</strong> Complete M-Pesa, bank, or Paystack payment.</li>
              </ol>
            </Card>
            <Card className="p-5">
              <h2 className="font-semibold text-text">Need help?</h2>
              <div className="mt-3 space-y-2 text-sm">
                {school?.email && <a className="block text-accent hover:underline" href={`mailto:${school.email}`}>{school.email}</a>}
                {school?.phone && <a className="block text-accent hover:underline" href={`tel:${school.phone.replace(/\s+/g, '')}`}>{school.phone}</a>}
                {school?.address && <p className="text-text-muted">{school.address}</p>}
              </div>
            </Card>
          </aside>
        </div>
      </div>
    </section>
  );
}
