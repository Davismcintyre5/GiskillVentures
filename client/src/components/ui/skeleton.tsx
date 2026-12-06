import { cn } from '@/utils/cn';

export interface SkeletonProps {
  className?: string;
}

export const Skeleton = ({ className }: SkeletonProps) => (
  <div className={cn('animate-pulse rounded bg-surface-muted', className)} aria-hidden />
);

export default Skeleton;