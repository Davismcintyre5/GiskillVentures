import { useState } from 'react';
import { cn } from '@/utils/cn';
import { initials } from '@/utils/initials';

export interface AvatarProps {
  src?: string | null;
  name?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
};

export const Avatar = ({ src, name, size = 'md', className }: AvatarProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const fallback = initials(name || '');
  const imageSrc = src && src !== failedSrc ? src : null;
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center overflow-hidden rounded-full bg-surface-muted text-text',
        sizeClasses[size],
        className,
      )}
    >
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={name ? `${name} profile photo` : 'Profile photo'}
          className="h-full w-full object-cover"
          onError={() => setFailedSrc(imageSrc)}
        />
      ) : (
        fallback || '?'
      )}
    </span>
  );
};

export default Avatar;