import type { InfobarContent } from '@shared/components/ui/Infobar';

interface HeadingProps {
  title: string;
  description: string;
  infoContent?: InfobarContent;
}

export function Heading({ title, description }: HeadingProps) {
  return (
    <div>
      <div className='flex items-center gap-2'>
        <h2 className='text-3xl font-bold tracking-tight'>{title}</h2>
      </div>
      <p className='text-muted-foreground text-sm'>{description}</p>
    </div>
  );
}
