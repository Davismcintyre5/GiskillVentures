export const MAX_IMAGE_MB = 5;
export const MAX_PDF_MB = 10;
export const MAX_VIDEO_MB = 100;

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_DOC_TYPES = ['application/pdf'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm'];

type ValidateOpts = {
  maxMb?: number;
  allowedTypes?: string[];
};

type ValidateResult = { ok: true } | { ok: false; reason: string };

export const validateFile = (file: File, opts: ValidateOpts = {}): ValidateResult => {
  const maxMb = opts.maxMb ?? MAX_IMAGE_MB;
  const allowed = opts.allowedTypes ?? ALLOWED_IMAGE_TYPES;

  if (file.size > maxMb * 1024 * 1024) {
    return { ok: false, reason: `File exceeds ${maxMb} MB` };
  }

  if (!allowed.includes(file.type)) {
    return { ok: false, reason: `Unsupported file type: ${file.type || 'unknown'}` };
  }

  return { ok: true };
};

export const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
};

export default validateFile;