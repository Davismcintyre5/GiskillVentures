export type CareerRequestStatus =
  | 'payment_pending'
  | 'payment_failed'
  | 'submitted'
  | 'under_review'
  | 'shortlisted'
  | 'accepted'
  | 'rejected';

export type CareerSettings = {
  applicationFeeKes: number;
  exchangeRateUsdToKes: number;
};

export type CareerAdminSettings = CareerSettings & {
  careerSharePercentage: number;
  autoPublishCareerServices: boolean;
};

export type CareerBidStatus = 'submitted' | 'under_review' | 'shortlisted' | 'awarded' | 'not_selected';

export type CareerOpportunity = {
  _id: string;
  serviceName: string;
  details: string;
  amountKes: number;
  payoutAmountKes: number;
  sharePercentage: number;
  createdAt: string;
  myBidStatus: CareerBidStatus | null;
};

export type CareerBidProfile = {
  name: string;
  email: string;
  phone: string;
  country: string;
  profession: string;
  skills: string[];
  cv: { url: string; filename: string; publicId?: string };
  avatarUrl: string;
  links: {
    linkedin: string;
    portfolio: string;
    github: string;
  };
};

export type CareerBid = {
  _id: string;
  serviceRequest: {
    _id: string;
    serviceName: string;
    payment: { amountMinor: number; currency: string; status: string };
    careerListing: {
      status: string;
      payoutAmountKes: number;
      sharePercentage: number;
      payoutStatus: 'not_earned' | 'pending' | 'paid';
      completedAt: string | null;
      paidAt: string | null;
      paymentReference: string;
    };
    details?: string;
    requestUrl?: string;
    requestAttachments?: Array<{ url: string; filename: string }>;
    contact?: { name: string; email: string; phone: string; country: string };
    createdAt: string;
  } | null;
  proposal: string;
  status: CareerBidStatus;
  statusUpdatedAt: string | null;
  submission: {
    totalHours: number;
    message: string;
    url: string;
    attachments: Array<{ url: string; filename: string }>;
    submittedAt: string;
  } | null;
  liveSession: {
    _id: string;
    title: string;
    description: string;
    scheduledAt: string;
    durationMinutes: number;
    status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  } | null;
  allowCareerLiveSessions: boolean;
  createdAt: string;
};

export type CareerAdminOpportunity = {
  _id: string;
  reference: string;
  serviceName: string;
  details: string;
  contact: { name: string; email: string; phone: string; country: string };
  payment: { amountMinor: number; currency: string; status: string };
  status: string;
  assignedTo?: string | { _id: string; name: string } | null;
  careerListing?: {
    status: string;
    fullAmountKes: number | null;
    sharePercentage: number | null;
    payoutAmountKes: number | null;
    payoutStatus: 'not_earned' | 'pending' | 'paid';
  };
  careerBidCount: number;
  amountKes: number | null;
  createdAt: string;
};

export type CareerOpportunityUpdate = {
  _id: string;
  status: string;
  careerListing: NonNullable<CareerAdminOpportunity['careerListing']>;
};

export type CareerAdminBid = {
  _id: string;
  serviceRequest: {
    _id: string;
    reference: string;
    serviceName: string;
    payment: { amountMinor: number; currency: string; status: string };
    careerListing: NonNullable<CareerAdminOpportunity['careerListing']>;
  };
  applicant: CareerBidProfile;
  proposal: string;
  status: CareerBidStatus;
  statusUpdatedAt: string | null;
  submission: CareerBid['submission'];
  createdAt: string;
};

export type CareerSettlementDetails =
  | { method: 'mpesa'; accountName: string; phone: string; updatedAt?: string }
  | {
    method: 'bank';
    accountName: string;
    bankName: string;
    accountNumber: string;
    branch: string;
    swiftCode: string;
    updatedAt?: string;
  };

export type CareerPayoutSummary = {
  settlementDetails: CareerSettlementDetails | null;
  totals: { earnedKes: number; paidKes: number; pendingKes: number };
  items: Array<{
    serviceRequestId: string;
    serviceName: string;
    amountKes: number;
    status: 'pending' | 'paid';
    completedAt: string;
    paidAt: string | null;
    paymentReference: string;
  }>;
};

export type CareerAdminPayout = {
  serviceRequestId: string;
  reference: string;
  serviceName: string;
  amountKes: number;
  status: 'pending' | 'paid';
  completedAt: string;
  paidAt: string | null;
  paymentReference: string;
  careerUser: { id: string; name: string; email: string; phone: string } | null;
  settlementDetails: CareerSettlementDetails | null;
};

export type CareerProfile = {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  profession: string;
  skills: string[];
  cv: { url: string; filename: string } | null;
  avatarUrl: string;
  links: {
    linkedin: string;
    portfolio: string;
    github: string;
  };
  isComplete: boolean;
  missingFields: string[];
};

export type CareerCheckout = {
  reference: string;
  provider: 'mpesa' | 'paystack';
  amountMinor: number;
  currency: 'KES' | 'USD';
  authorizationUrl?: string;
  checkoutRequestId?: string;
};

export type CareerRegisteredApplicant = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  profession: string;
  skills: string[];
  cv: { url: string; filename: string } | null;
  avatarUrl: string;
  links: {
    linkedin: string;
    portfolio: string;
    github: string;
  };
  isProfileComplete: boolean;
  isActive: boolean;
  createdAt: string;
};

export type CareerRequest = {
  _id: string;
  reference: string;
  applicantUser: string;
  applicant: {
    name: string;
    email: string;
    phone: string;
    country: string;
    profession: string;
    skills: string[];
    cv: { url: string; filename: string; publicId?: string };
    avatarUrl: string;
    links: {
      linkedin: string;
      portfolio: string;
      github: string;
    };
  };
  application: {
    message: string;
  };
  fee: {
    amountKes: number;
    exchangeRateUsdToKes: number | null;
  };
  payment: {
    provider: 'mpesa' | 'paystack';
    status: 'pending' | 'paid' | 'failed';
    amountMinor: number;
    currency: 'KES' | 'USD';
    reference: string;
    receipt: string;
    failureMessage: string;
    paidAt: string | null;
  };
  status: CareerRequestStatus;
  statusUpdatedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
