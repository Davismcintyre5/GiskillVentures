import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import {
  checkAdmissionStatus,
  downloadAdmissionLetter,
  initiateAdmitPayment,
} from '@/api/public/admitOnline';
import { formatMoney } from '@/utils/formatMoney';
import { isValidKenyanPhone, normalizeKenyanPhone } from '@/utils/formatPhone';
import { errorMessage } from '@/utils/errorMessage';
import { downloadBlob } from '@/utils/download';
import { Card, Button, Input, FormField, Select, DatePicker, Alert, Spinner } from '@/components/ui';

export default function AdmitOnlinePage() {
  const [searchParams] = useSearchParams();
  const [ref, setRef] = useState(searchParams.get('ref') || '');
  const [searchRef, setSearchRef] = useState(searchParams.get('ref') || '');
  
  // Form state
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [gender, setGender] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [address, setAddress] = useState('');

  const [isPaying, setIsPaying] = useState(false);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isDownloadingLetter, setIsDownloadingLetter] = useState(false);

  const { data: applicant, isLoading, isError, error } = useQuery({
    queryKey: ['admit-status', searchRef],
    queryFn: () => checkAdmissionStatus(searchRef),
    enabled: !!searchRef,
    retry: 0,
  });

  useEffect(() => {
    if (applicant && !applicant.isAdmitted) {
      setPhone(normalizeKenyanPhone(applicant.phone || ''));
      setIdNumber(applicant.idNumber || '');
      setGender(applicant.gender || '');
      setDateOfBirth(applicant.dateOfBirth ? new Date(applicant.dateOfBirth).toISOString().split('T')[0] : '');
      setAddress(applicant.address || '');
    }
    if (applicant?.isAdmitted) {
      setSuccess(true);
    }
  }, [applicant]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (paymentId && !success) {
      interval = setInterval(async () => {
        try {
          const res = await checkAdmissionStatus(searchRef);
          if (res.isAdmitted) {
            setSuccess(true);
            setPaymentId(null);
          }
        } catch (err) {}
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [paymentId, searchRef, success]);

  const payMutation = useMutation({
    mutationFn: (mpesaPhone: string) => initiateAdmitPayment(searchRef, mpesaPhone, { idNumber, gender, dateOfBirth, address }),
    onSuccess: (data) => {
      setPaymentId(data.paymentId);
    },
    onError: (err) => {
      setIsPaying(false);
      alert(errorMessage(err));
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (ref.trim()) {
      setSearchRef(ref.trim());
    }
  };

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    const mpesaPhone = normalizeKenyanPhone(phone);
    if (!isValidKenyanPhone(mpesaPhone)) {
      setPhoneError('Enter a valid Kenyan mobile number, such as 0712345678.');
      return;
    }

    setPhone(mpesaPhone);
    setPhoneError('');
    setIsPaying(true);
    payMutation.mutate(mpesaPhone);
  };

  const handleDownloadAdmissionLetter = async () => {
    setIsDownloadingLetter(true);
    try {
      const pdf = await downloadAdmissionLetter(searchRef);
      const safeRef = searchRef.replace(/[^a-z0-9-]/gi, '-');
      downloadBlob(pdf, `Admission-Letter-${safeRef}.pdf`);
    } catch (err) {
      alert(errorMessage(err));
    } finally {
      setIsDownloadingLetter(false);
    }
  };

  if (isLoading && searchRef) {
    return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  }

  return (
    <section className="bg-surface py-16 sm:py-24 min-h-[70vh]">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-text mb-2">Admit Online</h1>
          <p className="text-sm text-text-muted">Complete your details and pay the deposit to secure your admission.</p>
        </div>

        <Card className="p-6">
          {success ? (
            <div className="text-center space-y-6 py-8">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/20 text-success">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-8 w-8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold text-text">You are admitted!</h3>
                <p className="text-sm text-text-muted mt-2">Check your email for your Admission Letter and login details.</p>
              </div>
              <Button
                type="button"
                variant="accent"
                loading={isDownloadingLetter}
                onClick={handleDownloadAdmissionLetter}
              >
                Download Admission Letter
              </Button>
              <Link to="/trainee/auth/login">
                <Button variant="primary">Go to Trainee Portal</Button>
              </Link>
            </div>
          ) : (
            <>
              {!applicant && !isError && (
                <form onSubmit={handleSearch} className="flex flex-col gap-4">
                  <FormField label="Reference Number" required>
                    <Input 
                      placeholder="e.g. REF/GSV0001" 
                      value={ref}
                      onChange={(e) => setRef(e.target.value)}
                      className="uppercase"
                    />
                  </FormField>
                  <Button type="submit" variant="primary" disabled={!ref.trim()}>
                    Find My Offer
                  </Button>
                </form>
              )}

              {isError && (
                <Alert variant="danger" title="Not Found">
                  {errorMessage(error) || 'We could not find your offer.'}
                </Alert>
              )}

              {applicant && !applicant.isAdmitted && (
                <div className="space-y-6">
                  <div className="rounded-lg border border-border bg-surface-muted p-4">
                    <p className="text-sm font-medium text-text">{applicant.name}</p>
                    <p className="text-sm text-text-muted mt-1">{applicant.course?.title}</p>
                    <div className="mt-3 flex justify-between items-center">
                      <span className="text-sm text-text-muted">Deposit Required</span>
                      <span className="font-bold text-accent">{formatMoney(applicant.depositRequiredCents || 0)}</span>
                    </div>
                  </div>

                  {!paymentId ? (
                    <form onSubmit={handlePay} className="space-y-6 border-t border-border pt-6">
                      <h3 className="text-lg font-semibold text-text">Complete Your Details</h3>
                      
                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                          label="Phone Number (M-Pesa)"
                          required
                          error={phoneError}
                          hint="Enter a Kenyan mobile number, for example 0712345678 or +254712345678."
                        >
                          <Input 
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            required
                            placeholder="0712345678"
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              setPhoneError('');
                            }}
                            onBlur={() => setPhone(normalizeKenyanPhone(phone))}
                          />
                        </FormField>
                        <FormField label="National ID Number">
                          <Input 
                            value={idNumber}
                            onChange={(e) => setIdNumber(e.target.value)}
                            placeholder="e.g. 12345678"
                          />
                        </FormField>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label="Gender">
                          <Select 
                            placeholder="-- Gender --"
                            options={[
                              { value: 'male', label: 'Male' },
                              { value: 'female', label: 'Female' },
                              { value: 'other', label: 'Other' },
                            ]} 
                            value={gender}
                            onChange={(e) => setGender(e.target.value)}
                          />
                        </FormField>
                        <FormField label="Date of Birth">
                          <DatePicker 
                            value={dateOfBirth}
                            onChange={(e) => setDateOfBirth(e.target.value)}
                          />
                        </FormField>
                      </div>

                      <FormField label="Physical Address">
                        <Input 
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="e.g. Kisii Town"
                        />
                      </FormField>

                      <Button type="submit" variant="accent" className="w-full" loading={isPaying}>
                        Pay Deposit via M-Pesa
                      </Button>
                    </form>
                  ) : (
                    <div className="text-center space-y-4 border-t border-border pt-6">
                      <Spinner size="md" />
                      <p className="text-sm font-medium text-text">Check your phone for the M-Pesa prompt...</p>
                      <p className="text-xs text-text-muted">Enter your PIN to complete the payment.</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </section>
  );
}