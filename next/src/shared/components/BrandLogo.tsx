import Image from 'next/image';
import { cn } from '@shared/lib/utils';

interface BrandLogoProps {
  className?: string;
  preload?: boolean;
}

export function BrandLogo({ className, preload = false }: BrandLogoProps) {
  return (
    <Image
      src='/logo.png'
      alt='MIB POS'
      width={1200}
      height={543}
      sizes='200px'
      preload={preload}
      className={cn('h-auto object-contain', className)}
    />
  );
}
