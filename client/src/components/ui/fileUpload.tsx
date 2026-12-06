import { useRef, type ChangeEvent } from 'react';
import { cn } from '@/utils/cn';
import { validateFile, formatFileSize } from '@/utils/fileValidation';

export interface FileUploadProps {
  accept?: string;
  maxMb?: number;
  allowedTypes?: string[];
  onChange: (file: File | null) => void;
  value?: File | null;
  error?: string;
  className?: string;
}

export const FileUpload = ({
  accept,
  maxMb,
  allowedTypes,
  onChange,
  value,
  error,
  className,
}: FileUploadProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      onChange(null);
      return;
    }
    const result = validateFile(file, { maxMb, allowedTypes });
    if (!result.ok) {
      onChange(null);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }
    onChange(file);
  };

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="rounded border border-dashed border-border bg-surface px-4 py-6 text-sm text-text-muted hover:bg-surface-muted"
      >
        {value ? `Selected: ${value.name} (${formatFileSize(value.size)})` : 'Click to choose a file'}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleChange}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
};

export default FileUpload;