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
