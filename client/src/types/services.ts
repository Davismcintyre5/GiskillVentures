export type ServiceScope = 'global' | 'local';
export type ServicePricingType = 'one_time' | 'hourly';

export type ServiceAttachment = {
  url: string;
  filename: string;
};

export type Service = {
  _id: string;
  name: string;
  description: string;
  scope: ServiceScope;
  priceUsdCents: number;
  pricingType: ServicePricingType;
  estimatedHours: number | null;
  isActive: boolean;
  allowCareerContactSharing: boolean;
  allowCareerLiveSessions: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type PublicService = Pick<
  Service,
  '_id' | 'name' | 'description' | 'scope' | 'priceUsdCents' | 'pricingType' | 'estimatedHours'
>;

export type ServicePricing = {
  exchangeRateUsdToKes: number;
};

export type ServiceRequestStatus =
  | 'pending_payment'
  | 'payment_failed'
  | 'submitted'
  | 'assigned'
  | 'in_progress'
  | 'revision_requested'
  | 'work_submitted'
  | 'completed';

export type ServiceEarnings = {
  totals: {
    paidServiceCount: number;
    paidServicesKes: number;
    systemEarningsKes: number;
    careerEarningsKes: number;
    payoutPaidKes: number;
    payoutPendingKes: number;
  };
  items: Array<{
    serviceRequestId: string;
    reference: string;
    serviceName: string;
    paidAt: string | null;
    amountKes: number | null;
    systemEarningsKes: number | null;
    careerEarningsKes: number;
    payoutStatus: 'not_earned' | 'pending' | 'paid';
    payoutReference: string;
    createdAt: string;
  }>;
};

export type ServiceRequest = {
  _id: string;
  reference: string;
  service?: Pick<Service, 'name' | 'scope'> | string;
  serviceName: string;
  serviceScope: ServiceScope;
  servicePriceUsdCents: number;
  pricingType: ServicePricingType;
  estimatedHours: number | null;
  exchangeRateUsdToKes: number | null;
  contact: {
    name: string;
    email: string;
    phone: string;
    country: string;
  };
  details: string;
  requestUrl: string;
  requestAttachments: ServiceAttachment[];
  feedback: Array<{
    _id: string;
    type: 'review' | 'complaint' | 'redo';
    message: string;
    attachments: ServiceAttachment[];
    status: 'pending' | 'redo_approved' | 'resolved';
    adminResponse: string;
    submittedAt: string;
    reviewedAt: string | null;
  }>;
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
    attachments: ServiceAttachment[];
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

export type ServicePaymentStart = {
  alreadyPaid?: boolean;
  paymentProvider: 'mpesa' | 'paystack';
  amountMinor: number;
  currency: string;
  authorizationUrl?: string;
  checkoutRequestId?: string;
  paymentPhone?: string;
};

export type PublicServiceRequestStatus = {
  reference: string;
  serviceName: string;
  status:
    | Exclude<ServiceRequestStatus, 'assigned' | 'completed'>
    | 'in_progress'
    | 'delivered';
  details: string;
  requestUrl: string;
  requestAttachments: ServiceAttachment[];
  feedback: Array<{
    _id: string;
    type: 'review' | 'complaint' | 'redo';
    message: string;
    attachments: ServiceAttachment[];
    status: 'pending' | 'redo_approved' | 'resolved';
    adminResponse: string;
    submittedAt: string;
    reviewedAt: string | null;
  }>;
  payment: {
    provider: 'mpesa' | 'paystack';
    status: 'pending' | 'paid' | 'failed';
    amountMinor: number;
    currency: string;
    receipt: string;
    failureMessage: string;
  };
  canPay: boolean;
  canRequestMeeting: boolean;
  paymentPhone: string;
  createdAt: string;
  submission?: {
    message: string;
    url: string;
    attachments: ServiceAttachment[];
    submittedAt: string | null;
  };
  review?: {
    decision: 'deliver' | 'revise' | '';
    message: string;
    reviewedAt: string | null;
  };
  deliveredAt?: string;
};
