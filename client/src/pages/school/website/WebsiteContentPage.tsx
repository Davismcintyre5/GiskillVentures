import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSchool, updateSchool } from '@/api/school/school';
import { Alert, Button, Card, FormField, Input, Spinner, Switch, Textarea } from '@/components/ui';
import type { School, SchoolOperations, SponsorPackage, StudyAbroadContent, StudyAbroadPackage } from '@/types/school';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { QUERY_KEYS } from '@/utils/constants';
import { fromCents, toCents } from '@/utils/formatMoney';

type WebsiteContentForm = Pick<School, 'studyAbroad' | 'sponsorPackages' | 'operations'> & {
  studyAbroad: StudyAbroadContent;
  sponsorPackages: SponsorPackage[];
  operations: SchoolOperations;
};

const blankStudyPackage = (): StudyAbroadPackage => ({
  title: '',
  description: '',
  minimumFeeCents: 0,
  maximumFeeCents: 0,
  paymentNote: '',
});

const blankSponsorPackage = (): SponsorPackage => ({
  title: '',
  amountCents: 0,
  minimumContribution: false,
  description: '',
});

export default function WebsiteContentPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<WebsiteContentForm | null>(null);

  const { data: school, isLoading, isError, error } = useQuery({
    queryKey: ['school-admin'],
    queryFn: getSchool,
  });

  useEffect(() => {
    if (school?.studyAbroad && school.operations && school.sponsorPackages) {
      setForm({
        studyAbroad: school.studyAbroad,
        sponsorPackages: school.sponsorPackages,
        operations: school.operations,
      });
    }
  }, [school]);

  const saveMutation = useMutation({
    mutationFn: updateSchool,
    onSuccess: () => {
      toast({ title: 'Website content saved', variant: 'success' });
      void queryClient.invalidateQueries({ queryKey: ['school-admin'] });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.SCHOOL });
    },
    onError: (err) => toast({ title: 'Save failed', message: errorMessage(err), variant: 'danger' }),
  });

  if (isLoading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;

  if (isError || !form) {
    return (
      <div className="mx-auto max-w-xl py-20">
        <Alert variant="danger" title="Website Content Error">
          {error instanceof Error ? error.message : 'Failed to load website content.'}
        </Alert>
      </div>
    );
  }

  const updateStudyAbroad = <K extends keyof StudyAbroadContent>(key: K, value: StudyAbroadContent[K]) => {
    setForm({ ...form, studyAbroad: { ...form.studyAbroad, [key]: value } });
  };

  const updateOperations = <K extends keyof SchoolOperations>(key: K, value: SchoolOperations[K]) => {
    setForm({ ...form, operations: { ...form.operations, [key]: value } });
  };

  const updateStudyPackage = (index: number, patch: Partial<StudyAbroadPackage>) => {
    const packages = [...form.studyAbroad.packages];
    packages[index] = { ...packages[index], ...patch };
    updateStudyAbroad('packages', packages);
  };

  const updateSponsorPackage = (index: number, patch: Partial<SponsorPackage>) => {
    const sponsorPackages = [...form.sponsorPackages];
    sponsorPackages[index] = { ...sponsorPackages[index], ...patch };
    setForm({ ...form, sponsorPackages });
  };

  const handleSave = () => {
    saveMutation.mutate({
      studyAbroad: form.studyAbroad,
      sponsorPackages: form.sponsorPackages,
      operations: form.operations,
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Website & Client Information</h1>
          <p className="mt-1 text-sm text-text-muted">Edit public Study Abroad, sponsorship, intake, and operations information.</p>
        </div>
        <Button onClick={handleSave} loading={saveMutation.isPending}>Save Website Content</Button>
      </div>

      <Card className="space-y-5 p-6">
        <div>
          <h2 className="text-lg font-semibold text-text">Study Abroad & Visa Desk</h2>
          <p className="mt-1 text-sm text-text-muted">These details appear on the public Study Abroad page.</p>
        </div>
        <FormField label="Page Heading">
          <Input value={form.studyAbroad.heading} onChange={(e) => updateStudyAbroad('heading', e.target.value)} />
        </FormField>
        <FormField label="Introduction">
          <Textarea value={form.studyAbroad.introduction} onChange={(e) => updateStudyAbroad('introduction', e.target.value)} />
        </FormField>
        {form.studyAbroad.packages.map((service, index) => (
          <div key={service._id || index} className="space-y-4 rounded border border-border p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-text">Service {index + 1}</h3>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => updateStudyAbroad('packages', form.studyAbroad.packages.filter((_, itemIndex) => itemIndex !== index))}
              >
                Remove
              </Button>
            </div>
            <FormField label="Service Name">
              <Input value={service.title} onChange={(e) => updateStudyPackage(index, { title: e.target.value })} />
            </FormField>
            <FormField label="Description">
              <Textarea value={service.description} onChange={(e) => updateStudyPackage(index, { description: e.target.value })} />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Minimum Fee (KES)">
                <Input type="number" min="0" step="0.01" value={fromCents(service.minimumFeeCents)} onChange={(e) => updateStudyPackage(index, { minimumFeeCents: toCents(e.target.value) })} />
              </FormField>
              <FormField label="Maximum Fee (KES)">
                <Input type="number" min="0" step="0.01" value={fromCents(service.maximumFeeCents)} onChange={(e) => updateStudyPackage(index, { maximumFeeCents: toCents(e.target.value) })} />
              </FormField>
            </div>
            <FormField label="Payment Terms / Note">
              <Input value={service.paymentNote} onChange={(e) => updateStudyPackage(index, { paymentNote: e.target.value })} />
            </FormField>
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => updateStudyAbroad('packages', [...form.studyAbroad.packages, blankStudyPackage()])}>
          Add Study Abroad Service
        </Button>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Document Portal Heading">
            <Input value={form.studyAbroad.portalTitle} onChange={(e) => updateStudyAbroad('portalTitle', e.target.value)} />
          </FormField>
          <FormField label="Document Portal Description">
            <Textarea value={form.studyAbroad.portalDescription} onChange={(e) => updateStudyAbroad('portalDescription', e.target.value)} />
          </FormField>
        </div>
        <FormField label="Compliance Disclaimer">
          <Textarea value={form.studyAbroad.disclaimer} onChange={(e) => updateStudyAbroad('disclaimer', e.target.value)} />
        </FormField>
      </Card>

      <Card className="space-y-5 p-6">
        <div>
          <h2 className="text-lg font-semibold text-text">Sponsor Scholarship Packages</h2>
          <p className="mt-1 text-sm text-text-muted">These packages appear on the public About page.</p>
        </div>
        {form.sponsorPackages.map((sponsor, index) => (
          <div key={sponsor._id || index} className="space-y-4 rounded border border-border p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-text">Package {index + 1}</h3>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => setForm({
                  ...form,
                  sponsorPackages: form.sponsorPackages.filter((_, itemIndex) => itemIndex !== index),
                })}
              >
                Remove
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Package Name">
                <Input value={sponsor.title} onChange={(e) => updateSponsorPackage(index, { title: e.target.value })} />
              </FormField>
              <FormField label={sponsor.minimumContribution ? 'Minimum Contribution (KES)' : 'Amount (KES)'}>
                <Input type="number" min="0" step="0.01" value={fromCents(sponsor.amountCents)} onChange={(e) => updateSponsorPackage(index, { amountCents: toCents(e.target.value) })} />
              </FormField>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-text-muted">Display this amount as a minimum contribution.</p>
              <Switch checked={sponsor.minimumContribution || false} onCheckedChange={(checked) => updateSponsorPackage(index, { minimumContribution: checked })} />
            </div>
            <FormField label="What the package supports">
              <Textarea value={sponsor.description} onChange={(e) => updateSponsorPackage(index, { description: e.target.value })} />
            </FormField>
          </div>
        ))}
        <Button type="button" variant="outline" onClick={() => setForm({
          ...form,
          sponsorPackages: [...form.sponsorPackages, blankSponsorPackage()],
        })}>
          Add Sponsor Package
        </Button>
      </Card>

      <Card className="space-y-5 p-6">
        <div>
          <h2 className="text-lg font-semibold text-text">Intake & Operations</h2>
          <p className="mt-1 text-sm text-text-muted">Schedule and facilities information appears on the public About page.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Trainee Intake Window">
            <Input value={form.operations.intakeWindow} onChange={(e) => updateOperations('intakeWindow', e.target.value)} />
          </FormField>
          <FormField label="Official Training Launch">
            <Input value={form.operations.officialTrainingLaunch} onChange={(e) => updateOperations('officialTrainingLaunch', e.target.value)} />
          </FormField>
        </div>
        <FormField label="Schedule">
          <Textarea value={form.operations.schedule} onChange={(e) => updateOperations('schedule', e.target.value)} />
        </FormField>
        <FormField label="Trainer Coverage">
          <Textarea value={form.operations.trainers} onChange={(e) => updateOperations('trainers', e.target.value)} />
        </FormField>
        <FormField label="Equipment & Facilities">
          <Textarea value={form.operations.equipment} onChange={(e) => updateOperations('equipment', e.target.value)} />
        </FormField>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} loading={saveMutation.isPending}>Save Website Content</Button>
      </div>
    </div>
  );
}
