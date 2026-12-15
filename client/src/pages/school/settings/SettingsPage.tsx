import { useState, useEffect, useRef, type ChangeEvent } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSchool, updateSchool, uploadSchoolBrandAsset, type SchoolBrandAssetKey } from '@/api/school/school';
import { getSettings, updateSettings, updateMaintenance } from '@/api/school/settings';
import { QUERY_KEYS } from '@/utils/constants';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Card, Button, Input, FormField, Switch, Spinner, Alert, Tabs, Textarea, Select } from '@/components/ui';
import type { School } from '@/types/school';
import type { SystemSettings } from '@/types/school';
import {
  ALLOWED_DOC_TYPES,
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_MB,
  MAX_PDF_MB,
  validateFile,
} from '@/utils/fileValidation';

const BRAND_ASSETS: Array<{ key: SchoolBrandAssetKey; label: string; accept: string }> = [
  { key: 'logoUrl', label: 'Logo', accept: 'image/jpeg,image/png,image/webp' },
  { key: 'logoDarkUrl', label: 'Dark Logo', accept: 'image/jpeg,image/png,image/webp' },
  { key: 'logoLightUrl', label: 'Light Logo', accept: 'image/jpeg,image/png,image/webp' },
  { key: 'faviconUrl', label: 'Favicon', accept: 'image/jpeg,image/png,image/webp' },
  { key: 'stampUrl', label: 'Stamp', accept: 'image/jpeg,image/png,image/webp' },
  { key: 'certificateTemplateUrl', label: 'Certificate Template', accept: 'image/jpeg,image/png,image/webp' },
  { key: 'receiptTemplateUrl', label: 'Receipt Template', accept: 'image/jpeg,image/png,image/webp' },
  { key: 'directorSignatureUrl', label: 'Director Signature', accept: 'image/jpeg,image/png,image/webp' },
  { key: 'letterheadUrl', label: 'Letterhead', accept: 'image/jpeg,image/png,image/webp,application/pdf' },
];

type AutoSignDocumentKey = Exclude<keyof School['autoSignDocuments'], 'enabled'>;

const DEFAULT_AUTO_SIGN_DOCUMENTS: School['autoSignDocuments'] = {
  enabled: false,
  receipt: false,
  certificate: false,
  offerLetter: false,
  admissionLetter: false,
  courseBrochure: false,
  courseFeeStructure: false,
};

const SIGNABLE_DOCUMENTS: Array<{ key: AutoSignDocumentKey; label: string }> = [
  { key: 'receipt', label: 'Payment Receipts' },
  { key: 'certificate', label: 'Certificates' },
  { key: 'offerLetter', label: 'Offer Letters' },
  { key: 'admissionLetter', label: 'Admission Letters' },
  { key: 'courseBrochure', label: 'Course Brochures' },
  { key: 'courseFeeStructure', label: 'Course Fee Structures' },
];

type BrandAssetPreview = { url: string; mimeType: string };

const isPreviewableUrl = (value: string) => {
  try {
    const protocol = new URL(value, window.location.origin).protocol;
    return protocol === 'http:' || protocol === 'https:' || protocol === 'blob:';
  } catch {
    return false;
  }
};

export default function SettingsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState('branding');

  const { data: school, isLoading: loadingSchool, error: schoolError } = useQuery({ queryKey: ['school-admin'], queryFn: getSchool });
  const { data: settings, isLoading: loadingSettings, error: settingsError } = useQuery({ queryKey: ['settings'], queryFn: getSettings });

  const [brandingForm, setBrandingForm] = useState<Partial<School>>({});
  const [maintenanceForm, setMaintenanceForm] = useState<Partial<SystemSettings['maintenance']>>({});
  const [systemForm, setSystemForm] = useState<Partial<SystemSettings>>({});
  const [assetPreviews, setAssetPreviews] = useState<Partial<Record<SchoolBrandAssetKey, BrandAssetPreview>>>({});
  const [assetErrors, setAssetErrors] = useState<Partial<Record<SchoolBrandAssetKey, string>>>({});
  const assetPreviewUrls = useRef(new Map<SchoolBrandAssetKey, string>());

  useEffect(() => {
    if (school) setBrandingForm(school);
    if (settings?.maintenance) setMaintenanceForm(settings.maintenance);
    if (settings) {
      setSystemForm({
        ...settings,
        allowOnlineAdmission: settings.allowOnlineAdmission ?? true,
      });
    }
  }, [school, settings]);

  useEffect(() => () => {
    assetPreviewUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const setAssetPreview = (assetKey: SchoolBrandAssetKey, file?: File) => {
    const previousUrl = assetPreviewUrls.current.get(assetKey);
    if (previousUrl) URL.revokeObjectURL(previousUrl);
    assetPreviewUrls.current.delete(assetKey);

    if (!file) {
      setAssetPreviews((current) => {
        const next = { ...current };
        delete next[assetKey];
        return next;
      });
      return;
    }

    const url = URL.createObjectURL(file);
    assetPreviewUrls.current.set(assetKey, url);
    setAssetPreviews((current) => ({ ...current, [assetKey]: { url, mimeType: file.type } }));
  };

  const setAutoSignDocument = (key: keyof School['autoSignDocuments'], enabled: boolean) => {
    setBrandingForm((current) => ({
      ...current,
      autoSignDocuments: {
        ...DEFAULT_AUTO_SIGN_DOCUMENTS,
        ...current.autoSignDocuments,
        [key]: enabled,
      },
    }));
  };

  const brandAssetUploadMutation = useMutation({
    mutationFn: ({ assetKey, file }: { assetKey: SchoolBrandAssetKey; file: File }) =>
      uploadSchoolBrandAsset(assetKey, file),
    onSuccess: ({ url }, { assetKey }) => {
      setBrandingForm((current) => ({ ...current, [assetKey]: url }));
      setAssetPreview(assetKey);
      setAssetErrors((current) => ({ ...current, [assetKey]: undefined }));
      toast({
        title: 'Asset uploaded',
        message: 'Save Branding to apply the new asset.',
        variant: 'success',
      });
    },
    onError: (err, { assetKey }) => {
      const message = errorMessage(err);
      setAssetErrors((current) => ({ ...current, [assetKey]: message }));
      toast({ title: 'Upload failed', message, variant: 'danger' });
    },
  });

  const handleBrandAssetFileChange = (
    assetKey: SchoolBrandAssetKey,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;

    const allowedTypes = assetKey === 'letterheadUrl'
      ? [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOC_TYPES]
      : ALLOWED_IMAGE_TYPES;
    const isPdf = file.type === 'application/pdf';
    const validation = validateFile(file, {
      maxMb: isPdf ? MAX_PDF_MB : MAX_IMAGE_MB,
      allowedTypes,
    });
    if (!validation.ok) {
      setAssetErrors((current) => ({ ...current, [assetKey]: validation.reason }));
      return;
    }

    setAssetErrors((current) => ({ ...current, [assetKey]: undefined }));
    setAssetPreview(assetKey, file);
    brandAssetUploadMutation.mutate({ assetKey, file });
  };

  const brandingMutation = useMutation({
    mutationFn: updateSchool,
    onSuccess: () => {
      toast({ title: 'Branding updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['school-admin'] });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.SCHOOL });
    },
    onError: (err) => toast({ title: 'Update failed', message: errorMessage(err), variant: 'danger' }),
  });

  const maintenanceMutation = useMutation({
    mutationFn: updateMaintenance,
    onSuccess: () => {
      toast({ title: 'Maintenance updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['settings'] });
    },
    onError: (err) => toast({ title: 'Update failed', message: errorMessage(err), variant: 'danger' }),
  });

  const settingsMutation = useMutation({
    mutationFn: updateSettings,
    onSuccess: () => {
      toast({ title: 'Settings updated', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['settings'] });
      qc.invalidateQueries({ queryKey: QUERY_KEYS.MAINTENANCE });
    },
    onError: (err) => toast({ title: 'Update failed', message: errorMessage(err), variant: 'danger' }),
  });

  const saveBranding = () => {
    brandingMutation.mutate({
      name: brandingForm.name,
      shortName: brandingForm.shortName,
      tagline: brandingForm.tagline,
      description: brandingForm.description,
      vision: brandingForm.vision,
      mission: brandingForm.mission,
      logoUrl: brandingForm.logoUrl,
      logoDarkUrl: brandingForm.logoDarkUrl,
      logoLightUrl: brandingForm.logoLightUrl,
      faviconUrl: brandingForm.faviconUrl,
      stampUrl: brandingForm.stampUrl,
      letterheadUrl: brandingForm.letterheadUrl,
      certificateTemplateUrl: brandingForm.certificateTemplateUrl,
      receiptTemplateUrl: brandingForm.receiptTemplateUrl,
      directorSignatureUrl: brandingForm.directorSignatureUrl,
      autoSignDocuments: brandingForm.autoSignDocuments,
      primaryColor: brandingForm.primaryColor,
      secondaryColor: brandingForm.secondaryColor,
      accentColor: brandingForm.accentColor,
      email: brandingForm.email,
      phone: brandingForm.phone,
      address: brandingForm.address,
      socials: brandingForm.socials,
      hubs: brandingForm.hubs,
      admissionPrefix: brandingForm.admissionPrefix,
      receiptPrefix: brandingForm.receiptPrefix,
      currency: brandingForm.currency,
      showUsd: brandingForm.showUsd,
      exchangeRateUsdToKes: brandingForm.exchangeRateUsdToKes,
      fromEmail: brandingForm.fromEmail,
      fromName: brandingForm.fromName,
      smsSenderId: brandingForm.smsSenderId,
      domain: brandingForm.domain,
      timezone: brandingForm.timezone,
    });
  };

  if (loadingSchool || loadingSettings) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;
  if (!school || !settings) {
    return (
      <div className="mx-auto max-w-xl py-20">
        <Alert variant="danger" title="Settings Error">
          {schoolError || settingsError
            ? errorMessage(schoolError || settingsError)
            : 'Settings data was not returned.'}
        </Alert>
      </div>
    );
  }

  const tabs = [
    { value: 'branding', label: 'School Branding' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'system', label: 'System & Backups' },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-text">Settings</h1>
        <p className="mt-1 text-sm text-text-muted">Manage your school's public identity and system controls.</p>
      </div>

      <Tabs tabs={tabs} value={activeTab} onChange={setActiveTab} />

      {activeTab === 'branding' && (
        <Card className="p-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="School Name" required>
              <Input value={brandingForm.name || ''} onChange={(e) => setBrandingForm({ ...brandingForm, name: e.target.value })} />
            </FormField>
            <FormField label="Short Name" required>
              <Input value={brandingForm.shortName || ''} onChange={(e) => setBrandingForm({ ...brandingForm, shortName: e.target.value })} />
            </FormField>
          </div>
          
          <FormField label="Tagline">
            <Input value={brandingForm.tagline || ''} onChange={(e) => setBrandingForm({ ...brandingForm, tagline: e.target.value })} />
          </FormField>

          <FormField label="Description">
            <Textarea value={brandingForm.description || ''} onChange={(e) => setBrandingForm({ ...brandingForm, description: e.target.value })} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Vision">
              <Textarea value={brandingForm.vision || ''} onChange={(e) => setBrandingForm({ ...brandingForm, vision: e.target.value })} />
            </FormField>
            <FormField label="Mission">
              <Textarea value={brandingForm.mission || ''} onChange={(e) => setBrandingForm({ ...brandingForm, mission: e.target.value })} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Primary Color">
              <Input type="color" value={brandingForm.primaryColor || '#162A45'} onChange={(e) => setBrandingForm({ ...brandingForm, primaryColor: e.target.value })} />
            </FormField>
            <FormField label="Secondary Color">
              <Input type="color" value={brandingForm.secondaryColor || '#2B4C7E'} onChange={(e) => setBrandingForm({ ...brandingForm, secondaryColor: e.target.value })} />
            </FormField>
            <FormField label="Accent Color">
              <Input type="color" value={brandingForm.accentColor || '#D97706'} onChange={(e) => setBrandingForm({ ...brandingForm, accentColor: e.target.value })} />
            </FormField>
          </div>

          <h2 className="border-t border-border pt-5 text-lg font-semibold text-text">Brand Assets</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {BRAND_ASSETS.map(({ key, label, accept }) => {
              const localPreview = assetPreviews[key];
              const url = localPreview?.url || brandingForm[key] || '';
              const canPreview = Boolean(url) && isPreviewableUrl(url);
              const isPdf = localPreview?.mimeType === 'application/pdf'
                || (!localPreview && /\.pdf(?:$|[?#])/i.test(url));
              const isUploading = brandAssetUploadMutation.isPending
                && brandAssetUploadMutation.variables?.assetKey === key;
              const assetHint = isUploading
                ? 'Uploading...'
                : key === 'receiptTemplateUrl'
                  ? 'Use an A5 portrait background with blank space for receipt details. Save Branding to apply.'
                  : key === 'directorSignatureUrl'
                    ? 'A transparent PNG is recommended for the director signature.'
                  : 'Upload, preview, then save Branding to apply.';

              return (
                <div key={key} className="space-y-3 rounded border border-border p-4">
                  <FormField
                    label={`Upload ${label}`}
                    hint={assetHint}
                    error={assetErrors[key]}
                  >
                    <Input
                      type="file"
                      accept={accept}
                      disabled={brandAssetUploadMutation.isPending}
                      onChange={(event) => handleBrandAssetFileChange(key, event)}
                    />
                  </FormField>
                  <FormField label={`${label} URL`}>
                    <Input
                      value={brandingForm[key] || ''}
                      disabled={brandAssetUploadMutation.isPending}
                      onChange={(event) => {
                        setBrandingForm({ ...brandingForm, [key]: event.target.value });
                        setAssetPreview(key);
                        setAssetErrors((current) => ({ ...current, [key]: undefined }));
                      }}
                    />
                  </FormField>
                  {canPreview ? (
                    isPdf ? (
                      <iframe
                        src={url}
                        title={`${label} preview`}
                        className="h-64 w-full rounded border border-border bg-surface"
                      />
                    ) : (
                      <div className="flex h-32 items-center justify-center rounded border border-border bg-surface p-3">
                        <img src={url} alt={`${label} preview`} className="max-h-full max-w-full object-contain" />
                      </div>
                    )
                  ) : (
                    <div className="flex h-32 items-center justify-center rounded border border-dashed border-border text-sm text-text-muted">
                      {url ? 'Preview unavailable for this URL' : 'No preview available'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t border-border pt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold text-text">Auto Sign Documents</h2>
                <p className="text-sm text-text-muted">
                  Enable automatic signing, then choose which generated documents to sign.
                </p>
              </div>
              <Switch
                checked={brandingForm.autoSignDocuments?.enabled ?? false}
                onCheckedChange={(enabled) => setAutoSignDocument('enabled', enabled)}
              />
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {SIGNABLE_DOCUMENTS.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-4 rounded border border-border p-3">
                  <span className="text-sm font-medium text-text">{label}</span>
                  <Switch
                    checked={brandingForm.autoSignDocuments?.[key] ?? false}
                    onCheckedChange={(enabled) => setAutoSignDocument(key, enabled)}
                  />
                </div>
              ))}
            </div>
          </div>

          <h2 className="border-t border-border pt-5 text-lg font-semibold text-text">Contact & Locale</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Contact Email">
              <Input type="email" value={brandingForm.email || ''} onChange={(e) => setBrandingForm({ ...brandingForm, email: e.target.value })} />
            </FormField>
            <FormField label="Contact Phone">
              <Input value={brandingForm.phone || ''} onChange={(e) => setBrandingForm({ ...brandingForm, phone: e.target.value })} />
            </FormField>
            <FormField label="Address">
              <Input value={brandingForm.address || ''} onChange={(e) => setBrandingForm({ ...brandingForm, address: e.target.value })} />
            </FormField>
            <FormField label="Website Domain">
              <Input value={brandingForm.domain || ''} onChange={(e) => setBrandingForm({ ...brandingForm, domain: e.target.value })} />
            </FormField>
            <FormField label="Default Currency">
              <Input value={brandingForm.currency || 'KES'} onChange={(e) => setBrandingForm({ ...brandingForm, currency: e.target.value.toUpperCase() })} maxLength={3} />
            </FormField>
            <FormField label="Timezone">
              <Input value={brandingForm.timezone || 'Africa/Nairobi'} onChange={(e) => setBrandingForm({ ...brandingForm, timezone: e.target.value })} />
            </FormField>
            <FormField label="Admission Number Prefix">
              <Input value={brandingForm.admissionPrefix || ''} onChange={(e) => setBrandingForm({ ...brandingForm, admissionPrefix: e.target.value })} />
            </FormField>
            <FormField label="Receipt Number Prefix">
              <Input value={brandingForm.receiptPrefix || ''} onChange={(e) => setBrandingForm({ ...brandingForm, receiptPrefix: e.target.value })} />
            </FormField>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-5">
            <div>
              <p className="font-medium text-text">Show USD Prices</p>
              <p className="text-sm text-text-muted">Display USD alongside local prices.</p>
            </div>
            <Switch
              checked={brandingForm.showUsd || false}
              onCheckedChange={(checked) => setBrandingForm({ ...brandingForm, showUsd: checked })}
            />
          </div>
          {brandingForm.showUsd && (
            <FormField label="KES per USD">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={brandingForm.exchangeRateUsdToKes || ''}
                onChange={(e) => setBrandingForm({ ...brandingForm, exchangeRateUsdToKes: Number(e.target.value) })}
              />
            </FormField>
          )}

          <h2 className="border-t border-border pt-5 text-lg font-semibold text-text">Email & Social</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Sender Email">
              <Input type="email" value={brandingForm.fromEmail || ''} onChange={(e) => setBrandingForm({ ...brandingForm, fromEmail: e.target.value })} />
            </FormField>
            <FormField label="Sender Name">
              <Input value={brandingForm.fromName || ''} onChange={(e) => setBrandingForm({ ...brandingForm, fromName: e.target.value })} />
            </FormField>
            <FormField label="SMS Sender ID">
              <Input value={brandingForm.smsSenderId || ''} onChange={(e) => setBrandingForm({ ...brandingForm, smsSenderId: e.target.value })} />
            </FormField>
            <FormField label="Facebook URL">
              <Input value={brandingForm.socials?.facebook || ''} onChange={(e) => setBrandingForm({ ...brandingForm, socials: { ...brandingForm.socials, facebook: e.target.value } })} />
            </FormField>
            <FormField label="Instagram URL">
              <Input value={brandingForm.socials?.instagram || ''} onChange={(e) => setBrandingForm({ ...brandingForm, socials: { ...brandingForm.socials, instagram: e.target.value } })} />
            </FormField>
            <FormField label="LinkedIn URL">
              <Input value={brandingForm.socials?.linkedin || ''} onChange={(e) => setBrandingForm({ ...brandingForm, socials: { ...brandingForm.socials, linkedin: e.target.value } })} />
            </FormField>
            <FormField label="YouTube URL">
              <Input value={brandingForm.socials?.youtube || ''} onChange={(e) => setBrandingForm({ ...brandingForm, socials: { ...brandingForm.socials, youtube: e.target.value } })} />
            </FormField>
            <FormField label="X / Twitter URL">
              <Input value={brandingForm.socials?.twitter || ''} onChange={(e) => setBrandingForm({ ...brandingForm, socials: { ...brandingForm.socials, twitter: e.target.value } })} />
            </FormField>
          </div>

          <div className="border-t border-border pt-5">
            <h2 className="mb-4 text-lg font-semibold text-text">Learning Hubs</h2>
            {(brandingForm.hubs || []).map((hub, index) => (
              <div key={`${hub.name}-${index}`} className="mb-4 grid gap-3 rounded border border-border p-4 sm:grid-cols-2">
                <FormField label="Hub Name">
                  <Input value={hub.name} onChange={(e) => {
                    const hubs = [...(brandingForm.hubs || [])];
                    hubs[index] = { ...hub, name: e.target.value };
                    setBrandingForm({ ...brandingForm, hubs });
                  }} />
                </FormField>
                <FormField label="Hub Phone">
                  <Input value={hub.phone} onChange={(e) => {
                    const hubs = [...(brandingForm.hubs || [])];
                    hubs[index] = { ...hub, phone: e.target.value };
                    setBrandingForm({ ...brandingForm, hubs });
                  }} />
                </FormField>
                <FormField label="Hub Address">
                  <Input value={hub.address} onChange={(e) => {
                    const hubs = [...(brandingForm.hubs || [])];
                    hubs[index] = { ...hub, address: e.target.value };
                    setBrandingForm({ ...brandingForm, hubs });
                  }} />
                </FormField>
                <FormField label="Map URL">
                  <Input value={hub.mapUrl} onChange={(e) => {
                    const hubs = [...(brandingForm.hubs || [])];
                    hubs[index] = { ...hub, mapUrl: e.target.value };
                    setBrandingForm({ ...brandingForm, hubs });
                  }} />
                </FormField>
                <Button variant="danger" size="sm" onClick={() => setBrandingForm({
                  ...brandingForm,
                  hubs: (brandingForm.hubs || []).filter((_, hubIndex) => hubIndex !== index),
                })}>
                  Remove hub
                </Button>
              </div>
            ))}
            <Button variant="outline" onClick={() => setBrandingForm({
              ...brandingForm,
              hubs: [...(brandingForm.hubs || []), { name: '', address: '', mapUrl: '', phone: '' }],
            })}>
              Add learning hub
            </Button>
          </div>

          <div className="flex justify-end pt-4">
            <Button variant="primary" onClick={saveBranding} loading={brandingMutation.isPending}>
              Save Branding
            </Button>
          </div>
        </Card>
      )}

      {activeTab === 'maintenance' && (
        <Card className="p-6 space-y-6">
          <Alert variant="warning" title="Caution">
            Enabling maintenance mode will block access to the portals.
          </Alert>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-text">Public Website</p>
                <p className="text-sm text-text-muted">Show overlay on marketing pages.</p>
              </div>
              <Switch 
                checked={maintenanceForm.web === 'on'} 
                onCheckedChange={(c) => setMaintenanceForm({ ...maintenanceForm, web: c ? 'on' : 'off' })} 
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-text">Staff & Teacher Portal</p>
                <p className="text-sm text-text-muted">Block access for admins and trainers.</p>
              </div>
              <Switch 
                checked={maintenanceForm.staff === 'on'} 
                onCheckedChange={(c) => setMaintenanceForm({ ...maintenanceForm, staff: c ? 'on' : 'off' })} 
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-text">Trainee Portal</p>
                <p className="text-sm text-text-muted">Block access for students.</p>
              </div>
              <Switch 
                checked={maintenanceForm.trainee === 'on'} 
                onCheckedChange={(c) => setMaintenanceForm({ ...maintenanceForm, trainee: c ? 'on' : 'off' })} 
              />
            </div>
          </div>

          <FormField label="Maintenance Message">
            <Textarea 
              value={maintenanceForm.message || ''} 
              onChange={(e) => setMaintenanceForm({ ...maintenanceForm, message: e.target.value })}
              placeholder="We'll be back soon..."
            />
          </FormField>

          <div className="flex justify-end pt-4">
            <Button variant="primary" onClick={() => maintenanceMutation.mutate(maintenanceForm)} loading={maintenanceMutation.isPending}>
              Save Maintenance
            </Button>
          </div>
        </Card>
      )}

      {activeTab === 'system' && (
        <Card className="p-6 space-y-6">
          <h2 className="text-lg font-semibold text-text">Notifications & Automation</h2>
          <p className="text-sm text-text-muted">
            Email and SMS switches are saved in system settings. The HDM_*_ENABLED environment values are only initial defaults.
          </p>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-text">Email Notifications</p>
              <p className="text-sm text-text-muted">Allow the system to send email notifications.</p>
            </div>
            <Switch
              checked={systemForm.emailEnabled ?? settings.emailEnabled}
              onCheckedChange={(c) => setSystemForm({ ...systemForm, emailEnabled: c })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-text">SMS Notifications</p>
              <p className="text-sm text-text-muted">Allow the system to send SMS notifications.</p>
            </div>
            <Switch
              checked={systemForm.smsEnabled ?? settings.smsEnabled}
              onCheckedChange={(c) => setSystemForm({ ...systemForm, smsEnabled: c })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-text">Automatic Certificates</p>
              <p className="text-sm text-text-muted">Automatically issue certificates when requirements are met.</p>
            </div>
            <Switch
              checked={systemForm.certificateAutoIssue ?? settings.certificateAutoIssue}
              onCheckedChange={(c) => setSystemForm({ ...systemForm, certificateAutoIssue: c })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-text">Allow Online Admission</p>
              <p className="text-sm text-text-muted">
                Allow access to the public online admission page and payment flow.
              </p>
            </div>
            <Switch
              checked={systemForm.allowOnlineAdmission ?? settings.allowOnlineAdmission ?? true}
              onCheckedChange={(checked) => setSystemForm({ ...systemForm, allowOnlineAdmission: checked })}
            />
          </div>

          <FormField label="Maintenance Alert Threshold (hours)">
            <Input
              type="number"
              min="1"
              value={systemForm.maintenanceAlertThresholdHours ?? settings.maintenanceAlertThresholdHours ?? 2}
              onChange={(e) => {
                const value = Number(e.target.value);
                if (Number.isFinite(value)) setSystemForm({ ...systemForm, maintenanceAlertThresholdHours: value });
              }}
            />
          </FormField>

          <h2 className="border-t border-border pt-5 text-lg font-semibold text-text">Backup Settings</h2>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-text">Enable Auto-Backups</p>
              <p className="text-sm text-text-muted">Automatically backup the database.</p>
            </div>
            <Switch 
              checked={systemForm.backupEnabled ?? settings.backupEnabled}
              onCheckedChange={(c) => setSystemForm({ ...systemForm, backupEnabled: c })}
            />
          </div>

          <FormField label="Backup Frequency">
            <Select 
              value={systemForm.backupFrequency || settings.backupFrequency || 'daily'}
              onChange={(e) => setSystemForm({ ...systemForm, backupFrequency: e.target.value as SystemSettings['backupFrequency'] })}
              options={[
                { value: 'daily', label: 'Daily (2:00 AM)' },
                { value: 'weekly', label: 'Weekly (Sunday 2:00 AM)' },
                { value: 'monthly', label: 'Monthly (1st of month 2:00 AM)' }
              ]}
            />
          </FormField>

          <FormField label="Retention Days">
            <Input 
              type="number" 
              value={systemForm.backupRetentionDays ?? settings.backupRetentionDays ?? 30}
              onChange={(e) => {
                const value = Number(e.target.value);
                if (Number.isInteger(value)) setSystemForm({ ...systemForm, backupRetentionDays: value });
              }}
              min={1}
            />
            <p className="text-xs text-text-muted mt-1">Backups older than this will be automatically deleted.</p>
          </FormField>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-text">Email on Completion</p>
              <p className="text-sm text-text-muted">Send a status email when a backup finishes.</p>
            </div>
            <Switch 
              checked={systemForm.backupEmailOnComplete ?? settings.backupEmailOnComplete}
              onCheckedChange={(c) => setSystemForm({ ...systemForm, backupEmailOnComplete: c })}
            />
          </div>

          <FormField label="Email Recipients (Comma separated)">
            <Input 
              value={(systemForm.backupEmailRecipients || settings.backupEmailRecipients || []).join(', ')}
              onChange={(e) => setSystemForm({
                ...systemForm,
                backupEmailRecipients: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
              })}
              placeholder="admin@example.com, owner@example.com"
            />
          </FormField>
          
          <div className="pt-4 border-t border-border flex justify-end">
            <Button
              variant="primary"
              onClick={() => settingsMutation.mutate(systemForm)}
              loading={settingsMutation.isPending}
            >
              Save System Settings
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}