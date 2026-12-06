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
  const fallback = initials(name || '');
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center overflow-hidden rounded-full bg-surface-muted text-text',
        sizeClasses[size],
        className,
      )}
    >
      {src ? (
        <img src={src} alt={name || ''} className="h-full w-full object-cover" />
      ) : (
        fallback || '?'
      )}
    </span>
  );
};

export default Avatar;