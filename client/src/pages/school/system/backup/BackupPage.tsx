import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listBackups, triggerBackup, uploadBackup, downloadBackup, emailBackup, deleteBackup } from '@/api/school/backup';
import { useToast } from '@/hooks/useToast';
import { errorMessage } from '@/utils/errorMessage';
import { Card, Button, Badge, Spinner, EmptyState, Input, Modal } from '@/components/ui';
import { downloadBlob } from '@/utils/download';

export default function BackupPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [emailBackupId, setEmailBackupId] = useState<string | null>(null);
  const [recipientEmail, setRecipientEmail] = useState('');

  const { data: backups, isLoading } = useQuery({
    queryKey: ['backups'],
    queryFn: listBackups,
  });

  const createMutation = useMutation({
    mutationFn: triggerBackup,
    onSuccess: () => {
      toast({ title: 'Backup started', message: 'This may take a few minutes.', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['backups'] });
    },
    onError: (err) => toast({ title: 'Backup failed', message: errorMessage(err), variant: 'danger' }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteBackup,
    onSuccess: () => {
      toast({ title: 'Backup deleted', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['backups'] });
    },
  });

  const emailMutation = useMutation({
    mutationFn: ({ id, email }: { id: string; email: string }) => emailBackup(id, email),
    onSuccess: () => {
      toast({ title: 'Backup sent', message: `Download link sent to ${recipientEmail}.`, variant: 'success' });
      setEmailBackupId(null);
      setRecipientEmail('');
    },
    onError: (err) => toast({ title: 'Email failed', message: errorMessage(err), variant: 'danger' }),
  });

  const handleDownload = async (id: string) => {
    try {
      const blob = await downloadBackup(id);
      downloadBlob(blob, `backup-${id}.json`);
    } catch (err) {
      toast({ title: 'Download failed', message: errorMessage(err), variant: 'danger' });
    }
  };

  const handleEmailSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (emailBackupId) emailMutation.mutate({ id: emailBackupId, email: recipientEmail.trim() });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      await uploadBackup(file);
      toast({ title: 'Backup uploaded', variant: 'success' });
      qc.invalidateQueries({ queryKey: ['backups'] });
    } catch (err) {
      toast({ title: 'Upload failed', message: errorMessage(err), variant: 'danger' });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (isLoading) return <div className="p-12 flex justify-center"><Spinner size="lg" /></div>;

  return (
    <div className="space-y-6 max-w-full overflow-hidden">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">System Backups</h1>
          <p className="mt-1 text-sm text-text-muted">Manage database backups and restoration files.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input type="file" accept=".json" className="hidden" ref={fileInputRef} onChange={handleUpload} />
          <Button variant="outline" onClick={() => fileInputRef.current?.click()} loading={isUploading} className="w-full sm:w-auto">
            Upload JSON
          </Button>
          <Button variant="primary" onClick={() => createMutation.mutate()} loading={createMutation.isPending} className="w-full sm:w-auto">
            Create Backup Now
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-5 py-3 font-medium text-text-muted">Date</th>
                <th className="px-5 py-3 font-medium text-text-muted">Type</th>
                <th className="px-5 py-3 font-medium text-text-muted">Status</th>
                <th className="px-5 py-3 font-medium text-text-muted">Size</th>
                <th className="px-5 py-3 font-medium text-text-muted text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {backups?.map((backup: any) => (
                <tr key={backup._id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3 text-text">
                    {new Date(backup.createdAt).toLocaleString()}
                  </td>
                  <td className="px-5 py-3 text-text-muted capitalize">{backup.triggeredBy}</td>
                  <td className="px-5 py-3">
                    <Badge variant={backup.status === 'success' ? 'success' : backup.status === 'failed' ? 'danger' : 'default'}>
                      {backup.status}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-text-muted">
                    {(backup.sizeBytes / 1024 / 1024).toFixed(2)} MB
                  </td>
                  <td className="px-5 py-3 text-right space-x-2">
                    <Button variant="outline" size="sm" disabled={backup.status !== 'success'} onClick={() => handleDownload(backup._id)}>
                      Download
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={backup.status !== 'success' || backup.storage !== 'cloudinary'}
                      title={backup.storage !== 'cloudinary' ? 'Email links require cloud storage' : undefined}
                      onClick={() => {
                        setEmailBackupId(backup._id);
                        setRecipientEmail('');
                      }}
                    >
                      Send to email
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => deleteMutation.mutate(backup._id)}>
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {(!backups || backups.length === 0) && (
          <EmptyState title="No backups yet" description="Create your first backup or upload a JSON file." />
        )}
      </Card>

      <Modal
        open={emailBackupId !== null}
        onClose={() => {
          if (!emailMutation.isPending) setEmailBackupId(null);
        }}
        title="Send backup to email"
        description="A secure, time-limited download link will be sent to this address."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setEmailBackupId(null)}
              disabled={emailMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="backup-email-form"
              loading={emailMutation.isPending}
            >
              Send email
            </Button>
          </>
        }
      >
        <form id="backup-email-form" onSubmit={handleEmailSubmit}>
          <label htmlFor="backup-recipient-email" className="mb-2 block text-sm font-medium text-text">
            Recipient email
          </label>
          <Input
            id="backup-recipient-email"
            type="email"
            autoComplete="email"
            required
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="name@example.com"
          />
        </form>
      </Modal>
    </div>
  );
}