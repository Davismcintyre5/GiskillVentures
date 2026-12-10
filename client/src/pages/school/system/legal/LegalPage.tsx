import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { listLegalDocs, createLegalDoc } from '@/api/school/legal';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Card, Button, Input, FormField, Select, Badge, Modal, Spinner, EmptyState, Textarea } from '@/components/ui';

const legalSchema = z.object({
  type: z.enum(['terms', 'privacy', 'refund', 'cookie', '']).superRefine((type, ctx) => {
    if (!type) ctx.addIssue({ code: 'custom', message: 'Document type required' });
  }),
  title: z.string().min(2, 'Title required'),
  content: z.string().min(10, 'Content required'),
});

type LegalForm = z.infer<typeof legalSchema>;

const TITLES: Record<string, string> = {
  terms: 'Terms of Service',
  privacy: 'Privacy Policy',
  refund: 'Refund Policy',
  cookie: 'Cookie Policy',
};

export default function LegalPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: docs, isLoading } = useQuery({
    queryKey: ['legal-docs'],
    queryFn: listLegalDocs,
  });

  const form = useForm<LegalForm>({
    resolver: zodResolver(legalSchema),
    defaultValues: {
      type: '',
      title: '',
      content: '',
    }
  });

  const createMutation = useMutation({
    mutationFn: createLegalDoc,
    onSuccess: () => {
      toast({ title: 'Legal document published', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['legal-docs'] });
      setIsModalOpen(false);
      form.reset();
    },
    onError: (err) => toast({ title: 'Failed', message: errorMessage(err), variant: 'danger' }),
  });

  const onSubmit = form.handleSubmit((values) => createMutation.mutate(values));

  const handleOpenNew = () => {
    form.reset({
      type: '',
      title: '',
      content: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (doc: any) => {
    form.reset({
      type: doc.type,
      title: doc.title,
      content: doc.content,
    });
    setIsModalOpen(true);
  };

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Legal Documents</h1>
          <p className="mt-1 text-sm text-text-muted">Manage public terms, privacy policies, and other legal pages.</p>
        </div>
        <Button variant="primary" onClick={handleOpenNew} className="w-full sm:w-auto">
          Publish New Version
        </Button>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {docs?.map((doc: any) => (
          <Card key={doc._id} className="p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold text-text">{doc.title}</h2>
              <Badge variant={doc.isCurrent ? 'success' : 'default'}>
                {doc.isCurrent ? 'Current' : 'Archived'}
              </Badge>
            </div>
            <p className="text-xs text-text-muted mb-4 uppercase tracking-wide">
              Version {doc.version} · {new Date(doc.effectiveAt).toLocaleDateString()}
            </p>
            <div className="flex-1 text-sm text-text-muted line-clamp-3 overflow-hidden relative">
              <div dangerouslySetInnerHTML={{ __html: doc.content }} />
              <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-surface to-transparent" />
            </div>
            <div className="mt-4 pt-4 border-t border-border flex justify-end">
              <Button variant="outline" size="sm" onClick={() => handleOpenEdit(doc)}>
                Update
              </Button>
            </div>
          </Card>
        ))}
      </div>
      
      {(!docs || docs.length === 0) && (
        <Card>
          <EmptyState title="No legal documents found" description="Publish your terms of service, privacy policy, etc." />
        </Card>
      )}

      <Modal 
        open={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Publish Legal Document"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" form="legal-form" variant="primary" loading={createMutation.isPending}>Publish</Button>
          </>
        }
      >
        <form id="legal-form" onSubmit={onSubmit} className="space-y-4">
          <FormField label="Document Type" required error={form.formState.errors.type?.message}>
            <Select 
              placeholder="-- Select document type --"
              options={[
                { value: 'terms', label: 'Terms of Service' },
                { value: 'privacy', label: 'Privacy Policy' },
                { value: 'refund', label: 'Refund Policy' },
                { value: 'cookie', label: 'Cookie Policy' }
              ]} 
              {...form.register('type')} 
              onChange={(e) => {
                form.setValue('type', e.target.value as any);
                form.setValue('title', TITLES[e.target.value]);
              }}
            />
          </FormField>
          <FormField label="Title" required>
            <Input {...form.register('title')} />
          </FormField>
          <FormField label="Content (HTML supported)" required>
            <Textarea 
              rows={10} 
              className="min-h-[200px] max-h-[40vh]" 
              {...form.register('content')} 
            />
          </FormField>
        </form>
      </Modal>
    </div>
  );
}