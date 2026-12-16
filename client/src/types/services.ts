export type ServiceScope = 'global' | 'local';

export type Service = {
  _id: string;
  name: string;
  description: string;
  scope: ServiceScope;
  priceUsdCents: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type PublicService = Pick<Service, '_id' | 'name' | 'description' | 'scope' | 'priceUsdCents'>;

export type ServicePricing = {
  exchangeRateUsdToKes: number;
};

export type ServiceRequestStatus =
  | 'pending_payment'
  | 'payment_failed'
  | 'submitted'
  | 'assigned'
  | 'revision_requested'
  | 'work_submitted'
  | 'completed';

export type ServiceRequest = {
  _id: string;
  reference: string;
  service?: Pick<Service, 'name' | 'scope'> | string;
  serviceName: string;
  serviceScope: ServiceScope;
  servicePriceUsdCents: number;
  exchangeRateUsdToKes: number | null;
  contact: {
    name: string;
    email: string;
    phone: string;
    country: string;
  };
  details: string;
  payment: {
    provider: 'mpesa' | 'paystack';
    status: 'pending' | 'paid' | 'failed';
    amountMinor: number;
    currency: string;
    reference: string;
    checkoutRequestId?: string;
    receipt?: string;
    failureMessage?: string;
  };
  status: ServiceRequestStatus;
  assignedTo?: { _id: string; name: string; email: string; role: string } | string | null;
  assignedBy?: { _id: string; name: string } | string | null;
  submission?: {
    message: string;
    url: string;
    attachments: Array<{ url: string; filename: string }>;
    submittedAt: string | null;
  };
  review?: {
    decision: 'deliver' | 'revise' | '';
    message: string;
    reviewedAt: string | null;
  };
  deliveredAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ServiceCatalog = {
  items: PublicService[];
  exchangeRateUsdToKes: number;
};

export type ServiceCheckout = {
  reference: string;
  paymentProvider: 'mpesa' | 'paystack';
  amountMinor: number;
  currency: string;
  authorizationUrl?: string;
  checkoutRequestId?: string;
  serviceName: string;
};

export type PublicServiceRequestStatus = {
  reference: string;
  serviceName: string;
  status: ServiceRequestStatus;
  payment: {
    provider: 'mpesa' | 'paystack';
    status: 'pending' | 'paid' | 'failed';
    amountMinor: number;
    currency: string;
    receipt: string;
    failureMessage: string;
  };
  createdAt: string;
  submission?: {
    message: string;
    url: string;
    attachments: Array<{ url: string; filename: string }>;
    submittedAt: string | null;
  };
  deliveredAt?: string;
};
