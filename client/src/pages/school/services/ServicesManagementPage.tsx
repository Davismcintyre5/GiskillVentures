import { useContext, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Badge, Button, Card, FormField, Input, Modal, Spinner, Textarea } from '@/components/ui';
import { createService, getServicePricing, listServices, updateService, updateServicePricing } from '@/api/school/services';
import { AuthContext } from '@/context/AuthContext';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney, toCents } from '@/utils/formatMoney';
import { QUERY_KEYS } from '@/utils/constants';
import type { Service } from '@/types/services';

type ServiceDraft = {
  name: string;
  description: string;
  price: string;
  pricingType: 'one_time' | 'hourly';
  estimatedHours: string;
  scope: 'global' | 'local';
  allowCareerContactSharing: boolean;
  allowCareerLiveSessions: boolean;
};
const EMPTY_DRAFT: ServiceDraft = {
  name: '',
  description: '',
  price: '',
  pricingType: 'one_time',
  estimatedHours: '',
  scope: 'local',
  allowCareerContactSharing: false,
  allowCareerLiveSessions: false,
};

export default function ServicesManagementPage() {
  const { user } = useContext(AuthContext);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isSuperAdmin = user?.role === 'super_admin';
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [draft, setDraft] = useState<ServiceDraft>(EMPTY_DRAFT);
  const [exchangeRate, setExchangeRate] = useState('');
  const [formError, setFormError] = useState('');

  const servicesQuery = useQuery({ queryKey: QUERY_KEYS.SERVICES, queryFn: listServices });
  const pricingQuery = useQuery({ queryKey: QUERY_KEYS.SERVICE_PRICING, queryFn: getServicePricing });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SERVICES }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SERVICE_PRICING }),
    ]);
  };
  const saveServiceMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: draft.name.trim(),
        description: draft.description.trim(),
        priceUsdCents: toCents(draft.price),
        pricingType: draft.pricingType,
        estimatedHours: draft.pricingType === 'hourly' ? Number(draft.estimatedHours) : null,
        scope: isSuperAdmin ? draft.scope : 'local' as const,
        allowCareerContactSharing: draft.allowCareerContactSharing,
        allowCareerLiveSessions: draft.allowCareerLiveSessions,
      };
      return editing ? updateService(editing._id, payload) : createService(payload);
    },
    onSuccess: async () => {
      await refresh();
      toast({ title: editing ? 'Service updated' : 'Service created', variant: 'success' });
      setEditing(null);
      setDraft(EMPTY_DRAFT);
      setIsModalOpen(false);
      setFormError('');
    },
    onError: (error: unknown) => setFormError(errorMessage(error)),
  });

  const pricingMutation = useMutation({
    mutationFn: updateServicePricing,
    onSuccess: async (response) => {
      await refresh();
      setExchangeRate(String(response.exchangeRateUsdToKes));
      toast({ title: 'Service exchange rate updated', variant: 'success' });
    },
    onError: (error: unknown) => toast({ title: 'Could not save exchange rate', message: errorMessage(error), variant: 'danger' }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ service, isActive }: { service: Service; isActive: boolean }) => updateService(service._id, { isActive }),
    onSuccess: async () => {
      await refresh();
      toast({ title: 'Service availability updated', variant: 'success' });
    },
    onError: (error: unknown) => toast({ title: 'Could not update service', message: errorMessage(error), variant: 'danger' }),
  });

  const openCreate = () => {
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setFormError('');
    setIsModalOpen(true);
  };
  const openEdit = (service: Service) => {
    setEditing(service);
    setDraft({
      name: service.name,
      description: service.description,
      price: (service.priceUsdCents / 100).toFixed(2),
      pricingType: service.pricingType || 'one_time',
      estimatedHours: service.estimatedHours ? String(service.estimatedHours) : '',
      scope: service.scope,
      allowCareerContactSharing: service.allowCareerContactSharing ?? false,
      allowCareerLiveSessions: service.allowCareerLiveSessions ?? false,
    });
    setFormError('');
    setIsModalOpen(true);
  };
  const closeModal = () => {
    setIsModalOpen(false);
    setEditing(null);
    setDraft(EMPTY_DRAFT);
    setFormError('');
  };

  if (servicesQuery.isLoading || pricingQuery.isLoading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  if (servicesQuery.isError || pricingQuery.isError) {
    return <Alert variant="danger" title="Services could not be loaded">Refresh the page and try again.</Alert>;
  }

  const services = servicesQuery.data || [];
  const currentRate = pricingQuery.data?.exchangeRateUsdToKes || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Services</h1>
          <p className="mt-1 text-sm text-text-muted">Create and price the services shown in the public catalog.</p>
        </div>
        <Button onClick={openCreate}>Add service</Button>
      </div>

      <Card>
        <h2 className="font-semibold text-text">Kenya service exchange rate</h2>
        <p className="mt-1 text-sm text-text-muted">Set the KES amount per USD for service requests paid by M-Pesa.</p>
        <form
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            const rate = Number(exchangeRate);
            if (!Number.isFinite(rate) || rate <= 0) {
              toast({ title: 'Enter a positive KES-per-USD rate', variant: 'danger' });
              return;
            }
            pricingMutation.mutate(rate);
          }}
        >
          <FormField label={`Current rate: ${currentRate || 'Not set'}`} className="max-w-xs">
            <Input type="number" min="0.01" step="0.01" required value={exchangeRate || String(currentRate || '')} onChange={(event) => setExchangeRate(event.target.value)} />
          </FormField>
          <Button type="submit" loading={pricingMutation.isPending}>Save rate</Button>
        </form>
      </Card>

      {services.length === 0 ? (
        <Card><p className="text-sm text-text-muted">No services created yet.</p></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {services.map((service) => (
            <Card key={service._id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Badge variant={service.scope === 'global' ? 'info' : 'default'}>{service.scope}</Badge>
                    <Badge variant={service.isActive ? 'success' : 'warning'}>{service.isActive ? 'Visible' : 'Hidden'}</Badge>
                  </div>
                  <h2 className="font-semibold text-text">{service.name}</h2>
                </div>
                <p className="text-right font-bold text-accent">
                  {service.pricingType === 'hourly'
                    ? `${formatMoney(service.priceUsdCents, 'USD')}/hour`
                    : formatMoney(service.priceUsdCents, 'USD')}
                  {service.pricingType === 'hourly' && service.estimatedHours && (
                    <span className="mt-1 block text-xs font-normal text-text-muted">
                      Estimate: {service.estimatedHours} hours · total {formatMoney(Math.round(service.priceUsdCents * service.estimatedHours), 'USD')}
                    </span>
                  )}
                </p>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-text-muted">{service.description || 'No description provided.'}</p>
              {(service.scope !== 'global' || isSuperAdmin) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(service)}>Edit</Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={statusMutation.isPending && statusMutation.variables?.service._id === service._id}
                    onClick={() => statusMutation.mutate({ service, isActive: !service.isActive })}
                  >
                    {service.isActive ? 'Hide from catalog' : 'Publish'}
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={isModalOpen} onClose={closeModal} title={editing ? 'Edit service' : 'Add service'}>
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); saveServiceMutation.mutate(); }}>
          <FormField label="Service name" required>
            <Input required maxLength={120} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
          </FormField>
          <FormField label="Description">
            <Textarea maxLength={4000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
          </FormField>
          <FormField label="Pricing model" required>
            <select
              className="h-10 w-full rounded border border-border bg-surface px-3 text-sm text-text"
              value={draft.pricingType}
              onChange={(event) => setDraft({
                ...draft,
                pricingType: event.target.value as 'one_time' | 'hourly',
                estimatedHours: event.target.value === 'hourly' ? draft.estimatedHours : '',
              })}
            >
              <option value="one_time">One-time payment</option>
              <option value="hourly">Per hour</option>
            </select>
          </FormField>
          <FormField label={draft.pricingType === 'hourly' ? 'Hourly rate (USD)' : 'Price (USD)'} required>
            <Input required type="number" min="0.01" step="0.01" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} />
          </FormField>
          {draft.pricingType === 'hourly' && (
            <FormField label="Estimated hours for this service" required>
              <Input
                required
                type="number"
                min="0.25"
                max="1000"
                step="0.25"
                value={draft.estimatedHours}
                onChange={(event) => setDraft({ ...draft, estimatedHours: event.target.value })}
              />
            </FormField>
          )}
          {isSuperAdmin && (
            <FormField label="Catalog scope">
              <select className="h-10 w-full rounded border border-border bg-surface px-3 text-sm text-text" value={draft.scope} onChange={(event) => setDraft({ ...draft, scope: event.target.value as 'global' | 'local' })}>
                <option value="local">Local</option>
                <option value="global">Global</option>
              </select>
            </FormField>
          )}
          <div className="space-y-3 rounded border border-border p-4">
            <p className="text-sm font-medium text-text">Career portal access</p>
            <label className="flex items-start gap-3 text-sm text-text">
              <input
                type="checkbox"
                checked={draft.allowCareerContactSharing}
                onChange={(event) => setDraft({
                  ...draft,
                  allowCareerContactSharing: event.target.checked,
                })}
              />
              <span>
                Allow Career users to receive customer contact details
                <span className="block text-xs text-text-muted">When disabled, Career users cannot see customer email, phone, or country.</span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm text-text">
              <input
                type="checkbox"
                checked={draft.allowCareerLiveSessions}
                onChange={(event) => setDraft({
                  ...draft,
                  allowCareerLiveSessions: event.target.checked,
                })}
              />
              <span>
                Allow live sessions and meeting requests
                <span className="block text-xs text-text-muted">When disabled, Career users cannot schedule live sessions and customers cannot request meetings.</span>
              </span>
            </label>
          </div>
          {formError && <Alert variant="danger" title="Could not save service">{formError}</Alert>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={closeModal}>Cancel</Button>
            <Button type="submit" loading={saveServiceMutation.isPending}>{editing ? 'Save changes' : 'Create service'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
