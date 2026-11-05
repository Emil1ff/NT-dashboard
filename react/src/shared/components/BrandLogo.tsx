import Image from 'next/image';
import logoUrl from '@shared/assets/images/logo-optimized.png';
import { cn } from '@shared/lib/utils';

interface BrandLogoProps {
  className?: string;
  preload?: boolean;
}

export function BrandLogo({ className, preload = false }: BrandLogoProps) {
  return (
    <Image
      src={logoUrl}
      alt='MIB POS'
      width={480}
      height={210}
      sizes='200px'
      preload={preload}
      className={cn('h-auto object-contain', className)}
    />
  );
}
