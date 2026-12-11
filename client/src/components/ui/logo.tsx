import { useContext } from 'react';
import { useSchool } from '@/hooks/useSchool';
import { ThemeContext } from '@/context/ThemeContext';
import { DEFAULT_LOGO, DEFAULT_LOGO_DARK, DEFAULT_LOGO_LIGHT } from '@/utils/constants';
import { cn } from '@/utils/cn';

export interface LogoProps {
  variant?: 'default' | 'dark' | 'light' | 'auto';
  className?: string;
  alt?: string;
  height?: number;
}

export const Logo = ({ variant = 'auto', className, alt, height = 32 }: LogoProps) => {
  const { school } = useSchool();
  const { resolved } = useContext(ThemeContext);

  let activeVariant = variant;
  if (variant === 'auto') {
    activeVariant = resolved === 'dark' ? 'dark' : 'default';
  }

  const src =
    activeVariant === 'dark'
      ? school?.logoDarkUrl || school?.logoUrl || DEFAULT_LOGO_DARK
      : activeVariant === 'light'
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