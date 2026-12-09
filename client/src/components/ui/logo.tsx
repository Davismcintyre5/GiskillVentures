import { useSchool } from '@/hooks/useSchool';
import { DEFAULT_LOGO, DEFAULT_LOGO_DARK, DEFAULT_LOGO_LIGHT } from '@/utils/constants';
import { cn } from '@/utils/cn';

export interface LogoProps {
  variant?: 'default' | 'dark' | 'light';
  className?: string;
  alt?: string;
  height?: number;
}

export const Logo = ({ variant = 'default', className, alt, height = 32 }: LogoProps) => {
  const { school } = useSchool();

  const src =
    variant === 'dark'
      ? school?.logoDarkUrl || school?.logoUrl || DEFAULT_LOGO_DARK
      : variant === 'light'
        ? school?.logoLightUrl || school?.logoUrl || DEFAULT_LOGO_LIGHT
        : school?.logoUrl || DEFAULT_LOGO;

  return (
    <img
      src={src}
      alt={alt || school?.name || 'Logo'}
      style={{ height }}
      className={cn('w-auto object-contain', className)}
    />
  );
};

export default Logo;