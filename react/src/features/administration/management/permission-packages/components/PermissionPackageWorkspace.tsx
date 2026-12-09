import { useState } from 'react';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useParams } from 'react-router-dom';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import {
  getPackageDetails,
  type PackageAudit,
  type PackageSafety
} from '@services/api/management/permission-packages/permissionPackagesApi';
import { Badge } from '@shared/components/ui/Badge';
import { Button, buttonVariants } from '@shared/components/ui/Button';
import { Icons } from '@shared/components/Icons';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { ManagementPageTabs } from '../../components/ManagementListControls';
import { Tabs, TabsContent, TabsTrigger } from '@shared/components/ui/Tabs';
import { PackageAssignmentsTable } from './PackageAssignmentsTable';
import { PackageMatrixEditor } from './PackageMatrixEditor';
import { PackageMetadataDialog } from './PermissionPackagesPage';

const packageTabs = ['audit', 'matrix', 'assignments'] as const;

const auditKeys = [
  'missing_permissions',
  'unknown_permissions',
  'legacy_permission_rows',
  'duplicate_permissions',
  'missing_fields',
  'unknown_fields'
] as const;

export function PermissionPackageWorkspace() {
  const { id: param } = useParams();
  const id = Number(param);
  return <PackageWorkspace key={id} id={id} />;
}

function PackageWorkspace({ id }: { id: number }) {
  const { t, locale } = useI18n();
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useQueryState(
    'tab',
    parseAsStringLiteral(packageTabs).withDefault('audit').withOptions({ history: 'push' })
  );
  const [matrixOpened, setMatrixOpened] = useState(tab === 'matrix');
  const valid = Number.isSafeInteger(id) && id > 0;
  const query = useQuery({
    queryKey: ['permission-package', id, locale],
    queryFn: ({ signal }) => getPackageDetails(id, signal),
    enabled: valid,
    retry: false
  });
  const result = query.data;
  const refresh = () => void query.refetch();
  return (
    <PageContainer
      pageTitle={result?.data.name ?? t('packages.title')}
      pageHeaderAction={
        <Link
          className={buttonVariants({ variant: 'outline' })}
          href='/dashboard/permission-packages'
        >
          <Icons.chevronLeft data-icon='inline-start' aria-hidden='true' />
          {t('packages.title')}
        </Link>
      }
      isLoading={valid && query.isPending}
      scrollMode='contained'
    >
      {result ? (
        <>
          <Tabs
            value={tab}
            className='min-h-0 flex-1'
            onValueChange={(value) => {
              if (value === 'matrix') setMatrixOpened(true);
              void setTab(value as (typeof packageTabs)[number]);
            }}
          >
            <ManagementPageTabs>
              <TabsTrigger value='audit'>{t('packages.audit')}</TabsTrigger>
              <TabsTrigger value='matrix'>{t('packages.matrix')}</TabsTrigger>
              <TabsTrigger value='assignments'>{t('packages.assignments')}</TabsTrigger>
            </ManagementPageTabs>
            <TabsContent
              value='audit'
              className='min-h-0 space-y-3 overflow-y-auto data-[hidden]:hidden'
            >
              <div className='flex flex-wrap items-start justify-between gap-3 p-1'>
                <div className='flex flex-wrap items-center gap-2'>
                  <Badge variant={result.data.status === 'active' ? 'default' : 'secondary'}>
                    {t(
                      result.data.status === 'active'
                        ? 'moduleAdmin.active'
                        : 'moduleAdmin.inactive'
                    )}
                  </Badge>
                  <span className='font-mono text-xs text-muted-foreground'>{result.data.key}</span>
                  {result.data.description && (
                    <p className='w-full text-sm text-muted-foreground'>
                      {result.data.description}
                    </p>
                  )}
                </div>
                <DataTableActionGroup>
                  <Button type='button' onClick={() => setEditing(true)}>
                    <Icons.edit data-icon='inline-start' aria-hidden='true' />
                    {t('packages.edit')}
                  </Button>
                </DataTableActionGroup>
              </div>
              <PackageAuditPanel audit={result.audit} safety={result.activation_safety} />
            </TabsContent>
            <TabsContent
              value='matrix'
              keepMounted
              className='min-h-0 overflow-y-auto data-[hidden]:hidden'
            >
              {(matrixOpened || tab === 'matrix') && (
                <PackageMatrixEditor id={id} onSaved={refresh} />
              )}
            </TabsContent>
            <TabsContent value='assignments' className='flex min-h-0 flex-col data-[hidden]:hidden'>
              <PackageAssignmentsTable id={id} onSaved={refresh} />
            </TabsContent>
          </Tabs>
          {editing && (
            <PackageMetadataDialog
              entry={result.data}
              onClose={() => setEditing(false)}
              onSaved={() => {
                setEditing(false);
                refresh();
              }}
            />
          )}
        </>
      ) : (
        <div className='space-y-3 rounded-xl border p-4' role='alert'>
          <p>{query.error?.message ?? t('common.noResults')}</p>
          {query.isError && (
            <Button variant='outline' onClick={refresh}>
              {t('common.tryAgain')}
            </Button>
          )}
        </div>
      )}
    </PageContainer>
  );
}

function PackageAuditPanel({ audit, safety }: { audit: PackageAudit; safety: PackageSafety }) {
  const { t } = useI18n();
  return (
    <div className='space-y-3'>
      <section className='space-y-3 rounded-xl border bg-card p-4'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <h2 className='text-base font-semibold'>
            {t(safety.enabled ? 'packages.enabled' : 'packages.disabled')}
          </h2>
          <Badge variant='outline'>
            {t('packages.activeAssignments')} · {safety.active_assignments_count ?? 0}
          </Badge>
        </div>
        <p className='text-muted-foreground'>{t('packages.limitHint')}</p>
        <div className='grid gap-3 md:grid-cols-2'>
          <AuditDetails title={t('packages.blockers')} entries={safety.blockers ?? []} severe />
          <AuditDetails title={t('packages.warnings')} entries={safety.warnings ?? []} />
        </div>
      </section>
      <section className='grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-2'>
        {auditKeys.map((key) => (
          <AuditDetails key={key} title={t(`packages.${key}`)} entries={audit[key] ?? []} />
        ))}
      </section>
    </div>
  );
}

function AuditDetails({
  title,
  entries,
  severe = false
}: {
  title: string;
  entries: string[];
  severe?: boolean;
}) {
  return (
    <details className='rounded-lg border'>
      <summary className='cursor-pointer px-3 py-2 font-medium'>
        <span className='mr-2'>{title}</span>
        <Badge variant={severe && entries.length ? 'destructive' : 'secondary'}>
          {entries.length}
        </Badge>
      </summary>
      {entries.length > 0 && (
        <ul className='max-h-48 space-y-1 overflow-auto border-t px-3 py-2'>
          {entries.map((entry) => (
            <li key={entry} className='break-all font-mono text-xs text-muted-foreground'>
              {entry}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
