'use client';

import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { Icons } from '@shared/components/Icons';
import { Badge } from '@shared/components/ui/Badge';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@shared/components/ui/Empty';

interface BusinessModulePageProps {
  title: string;
  section: string;
  description?: string;
  icon?: keyof typeof Icons;
}

export function BusinessModulePage({
  title,
  section,
  description,
  icon = 'page'
}: BusinessModulePageProps) {
  const Icon = Icons[icon];
  const { t, translateNavigation } = useI18n();
  const localizedTitle = translateNavigation(title);
  const localizedSection = translateNavigation(section);

  return (
    <PageContainer
      pageTitle={localizedTitle}
      pageDescription={description ?? t('module.description', { section: localizedSection })}
      pageHeaderAction={<Badge variant='secondary'>{t('common.preparing')}</Badge>}
    >
      <Empty className='min-h-[420px] border'>
        <EmptyHeader>
          <EmptyMedia variant='icon'>
            <Icon />
          </EmptyMedia>
          <EmptyTitle>{t('module.readyTitle', { title: localizedTitle })}</EmptyTitle>
          <EmptyDescription>{t('module.readyDescription')}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Badge variant='outline'>{localizedSection}</Badge>
        </EmptyContent>
      </Empty>
    </PageContainer>
  );
}
