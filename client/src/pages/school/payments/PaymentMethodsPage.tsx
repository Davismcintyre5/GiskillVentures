import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listMethods, updateMethod, type PaymentMethodUpdate } from '@/api/school/paymentMethods';
import { Alert, Badge, Button, Card, FormField, Input, Modal, Select, Spinner, Switch } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS } from '@/utils/constants';
import type { PaymentMethod } from '@/types/school';

type ConfigField = {
  key: string;
  label: string;
  options?: Array<{ value: string; label: string }>;
};

const BANK_FIELDS: ConfigField[] = [
  { key: 'bankName', label: 'Bank name' },
  { key: 'accountName', label: 'Account name' },
  { key: 'accountNumber', label: 'Account number' },
  { key: 'branch', label: 'Branch' },
  { key: 'swiftCode', label: 'SWIFT code' },
];

const MPESA_FIELDS: ConfigField[] = [
  {
    key: 'collectionType',
    label: 'M-Pesa option',
    options: [
      { value: 'buy_goods', label: 'Buy Goods' },
      { value: 'paybill', label: 'Paybill' },
    ],
  },
];

const getConfigFields = (method: PaymentMethod, config: Record<string, string>): ConfigField[] => {
  if (method.code === 'bank') return BANK_FIELDS;
  if (method.code === 'mpesa') {
    if (!config.collectionType) return MPESA_FIELDS;
    return config.collectionType === 'paybill'
      ? [...MPESA_FIELDS, { key: 'businessNumber', label: 'Business number' }, { key: 'accountNumber', label: 'Account number' }]
      : [...MPESA_FIELDS, { key: 'tillNumber', label: 'Till number' }];
  }
  return [];
};

type UpdateVariables = {
  id: string;
  payload: PaymentMethodUpdate;
  successMessage: string;
};

export default function PaymentMethodsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editTarget, setEditTarget] = useState<PaymentMethod | null>(null);
  const [configDraft, setConfigDraft] = useState<Record<string, string>>({});

  const { data: methods, isLoading, isError, error } = useQuery({
    queryKey: QUERY_KEYS.SCHOOL_PAYMENT_METHODS,
    queryFn: listMethods,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: UpdateVariables) => updateMethod(id, payload),
    onSuccess: async (_method, variables) => {
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SCHOOL_PAYMENT_METHODS });
      toast({ title: variables.successMessage, variant: 'success' });
      if (variables.payload.config) setEditTarget(null);
    },
    onError: (err) => {
      toast({ title: 'Could not update payment method', message: errorMessage(err), variant: 'danger' });
    },
  });

  const openConfig = (method: PaymentMethod) => {
    setConfigDraft({ ...method.config });
    setEditTarget(method);
  };

  const saveConfig = () => {
    if (!editTarget) return;
    updateMutation.mutate({
      id: editTarget._id,
      payload: { config: configDraft },
      successMessage: 'Payment method configuration saved',
    });
  };

  if (isLoading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;

  if (isError) {
    return (
      <div className="mx-auto max-w-xl py-20">
        <Alert variant="danger" title="Payment Methods Error">
          {error instanceof Error ? error.message : 'Failed to load payment methods.'}
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Payment Methods</h1>
        <p className="mt-1 text-sm text-text-muted">
          Configure payment providers and turn the methods learners can use on or off.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {methods?.map((method: PaymentMethod) => (
          <Card key={method._id} className="p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-text">{method.name}</h2>
                  <Badge variant={method.mode === 'online' ? 'info' : 'default'}>
                    {method.mode === 'online' ? 'Online' : 'Manual'}
                  </Badge>
                  <Badge variant={method.isActive ? 'success' : 'default'}>
                    {method.isActive ? 'On' : 'Off'}
                  </Badge>
                  {!method.configurationReady && <Badge variant="warning">Setup required</Badge>}
                </div>
                <p className="text-xs font-mono text-text-muted">{method.code}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => openConfig(method)}>
                  Configure
                </Button>
                <Switch
                  checked={method.isActive}
                  disabled={
                    (updateMutation.isPending && updateMutation.variables?.id === method._id)
                    || (!method.isActive && !method.configurationReady)
                  }
                  onCheckedChange={(enabled) => updateMutation.mutate({
                    id: method._id,
                    payload: { isActive: enabled },
                    successMessage: `${method.name} ${enabled ? 'enabled' : 'disabled'}`,
                  })}
                  label={`${method.isActive ? 'Disable' : 'Enable'} ${method.name}`}
                />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={editTarget !== null}
        onClose={() => {
          if (!updateMutation.isPending) setEditTarget(null);
        }}
        title={`Configure ${editTarget?.name || 'payment method'}`}
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditTarget(null)} disabled={updateMutation.isPending}>
              Cancel
            </Button>
            {editTarget && getConfigFields(editTarget, configDraft).length > 0 && (
              <Button
                onClick={saveConfig}
                loading={updateMutation.isPending}
                disabled={editTarget.code === 'mpesa' && !configDraft.collectionType}
              >
                Save config
              </Button>
            )}
          </>
        }
      >
        {editTarget && (
          <div className="space-y-4">
            {editTarget.environmentStatus && (
              <div className="space-y-3 rounded border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-text">Environment: {editTarget.environmentStatus.environment}</span>
                  <Badge variant={editTarget.environmentStatus.ready ? 'success' : 'warning'}>
                    {editTarget.environmentStatus.ready ? 'Credentials configured' : 'Credentials missing'}
                  </Badge>
                </div>
                {editTarget.environmentStatus.missingVariables.length > 0 && (
                  <div className="text-sm text-text-muted">
                    <p>Missing environment variables:</p>
                    <ul className="mt-1 list-inside list-disc font-mono text-xs">
                      {editTarget.environmentStatus.missingVariables.map((variable) => (
                        <li key={variable}>{variable}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {getConfigFields(editTarget, configDraft).length === 0 && !editTarget.environmentStatus && (
              <p className="text-sm text-text-muted">No additional fields for this method.</p>
            )}
            {getConfigFields(editTarget, configDraft).map((field) => (
              <FormField key={field.key} label={field.label}>
                {field.options ? (
                  <Select
                    value={configDraft[field.key] || ''}
                    placeholder={`-- Select ${field.label.toLowerCase()} --`}
                    onChange={(event) => {
                      const value = event.target.value;
                      setConfigDraft((current) => field.key === 'collectionType'
                        ? { collectionType: value }
                        : { ...current, [field.key]: value });
                    }}
                    options={field.options}
                  />
                ) : (
                  <Input
                    autoComplete="off"
                    value={configDraft[field.key] || ''}
                    onChange={(event) => setConfigDraft((current) => ({
                      ...current,
                      [field.key]: event.target.value,
                    }))}
                  />
                )}
              </FormField>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
