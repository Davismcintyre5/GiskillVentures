import { useSchool } from '@/hooks/useSchool';
import { DEFAULT_LOGO } from '@/utils/constants';
import { cn } from '@/utils/cn';

export interface LogoProps {
  variant?: 'default' | 'dark' | 'light';
  className?: string;
  alt?: string;
}

export const Logo = ({ variant = 'default', className, alt }: LogoProps) => {
  const { school } = useSchool();

  const src =
    variant === 'dark'
      ? school?.logoDarkUrl || school?.logoUrl || DEFAULT_LOGO
      : variant === 'light'
        ? school?.logoLightUrl || school?.logoUrl || DEFAULT_LOGO
        : school?.logoUrl || DEFAULT_LOGO;

  return (
    <img
      src={src}
      alt={alt || school?.name || 'Logo'}
      className={cn('h-8 w-auto', className)}
    />
  );
};

export default Logo;