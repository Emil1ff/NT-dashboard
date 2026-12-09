import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PosApiError } from '@services/api/pos/posClient';
import { useI18n } from '@core/i18n/I18nProvider';
import {
  getPackageMatrix,
  savePackageMatrix,
  type PackageMatrix,
  type PackageMatrixModule,
  type PackageMatrixSelection,
  type PackageFieldLimit
} from '@services/api/management/permission-packages/permissionPackagesApi';
import { Badge } from '@shared/components/ui/Badge';
import { DataTableActionGroup } from '@shared/components/dataTable/DataTableActions';
import { Icons } from '@shared/components/Icons';
import { Button } from '@shared/components/ui/Button';
import { Checkbox } from '@shared/components/ui/Checkbox';
import { Input } from '@shared/components/ui/Input';
import { cn } from '@shared/lib/utils';

export function PackageMatrixEditor({ id, onSaved }: { id: number; onSaved: () => void }) {
  const { locale, t } = useI18n();
  const query = useQuery({
    queryKey: ['permission-package-matrix', id, locale],
    queryFn: ({ signal }) => getPackageMatrix(id, signal),
    retry: false,
    refetchOnWindowFocus: false
  });

  if (!query.data)
    return (
      <div className='rounded-xl border p-4' role={query.isError ? 'alert' : 'status'}>
        {query.error?.message ?? t('common.loading')}
        {query.isError && (
          <Button variant='outline' className='ml-3' onClick={() => void query.refetch()}>
            {t('common.tryAgain')}
          </Button>
        )}
      </div>
    );

  return (
    <MatrixSelection
      key={id}
      id={id}
      initial={query.data}
      onSaved={onSaved}
      reload={async () => {
        const result = await query.refetch({ throwOnError: true });
        return result.data;
      }}
    />
  );
}

function MatrixSelection({
  initial,
  id,
  onSaved,
  reload
}: {
  initial: PackageMatrix;
  id: number;
  onSaved: () => void;
  reload: () => Promise<PackageMatrix | undefined>;
}) {
  const { locale, t } = useI18n();
  const [stored, setStored] = useState(initial);
  const [selection, setSelection] = useState<PackageMatrixSelection>(() =>
    copySelection(initial.selection)
  );
  const [search, setSearch] = useState('');
  const [moduleKey, setModuleKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);
  const term = search.trim().toLocaleLowerCase(locale);
  const matches = (value: string) => value.toLocaleLowerCase(locale).includes(term);
  const modules = Object.values(stored.matrix).filter(
    (item) =>
      !term ||
      matches(item.display_name) ||
      matches(item.key) ||
      item.actions.some((action) => matches(action.display_name) || matches(action.name)) ||
      item.fields.some((field) => matches(field.display_name) || matches(field.field_key))
  );
  const selected = modules.find((item) => item.key === moduleKey) ?? modules[0];

  async function save() {
    setBusy(true);
    setError('');
    try {
      const result = await savePackageMatrix(id, stored.revision, selection);
      setStored((previous) => ({ ...previous, revision: result.revision }));
      setDirty(false);
      onSaved();
      toast.success(t('moduleAdmin.saved'));
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
      setStale(error instanceof PosApiError && error.statusCode === 409);
    } finally {
      setBusy(false);
    }
  }

  async function resetFromServer() {
    setBusy(true);
    try {
      const fresh = await reload();
      if (!fresh) return;
      setStored(fresh);
      setSelection(copySelection(fresh.selection));
      setDirty(false);
      setError('');
      setStale(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  function setField(field: PackageFieldLimit, effect: 'view' | 'update', value: boolean) {
    setDirty(true);
    setSelection((previous) => {
      const moduleFields = previous.fields[field.module_key] ?? {};
      const flags = moduleFields[field.field_key] ?? { view: false, update: false };
      return {
        ...previous,
        fields: {
          ...previous.fields,
          [field.module_key]: { ...moduleFields, [field.field_key]: { ...flags, [effect]: value } }
        }
      };
    });
  }

  return (
    <section className='space-y-3' aria-label={t('packages.matrix')}>
      <div className='flex flex-wrap items-start justify-between gap-3 p-1'>
        <Input
          className='w-full sm:max-w-80'
          aria-label={t('packages.matrixSearch')}
          placeholder={t('packages.matrixSearch')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <DataTableActionGroup>
          {stale && (
            <Button
              type='button'
              variant='outline'
              onClick={() => void resetFromServer()}
              disabled={busy}
            >
              <Icons.refresh data-icon='inline-start' aria-hidden='true' />
              {t('packages.reloadMatrix')}
            </Button>
          )}
          <Button type='button' onClick={() => void save()} disabled={!dirty || busy || stale}>
            <Icons.check data-icon='inline-start' aria-hidden='true' />
            {t('packages.saveMatrix')}
          </Button>
        </DataTableActionGroup>
        {error && (
          <div role='alert' className='flex w-full flex-wrap items-center gap-3 text-destructive'>
            <p>{error}</p>
          </div>
        )}
      </div>
      {selected ? (
        <div className='grid items-start gap-3 lg:grid-cols-[16rem_minmax(0,1fr)]'>
          <nav
            aria-label={t('moduleAdmin.catalog')}
            className='max-h-48 space-y-1 overflow-auto rounded-xl border bg-card p-2 lg:sticky lg:top-0 lg:max-h-[68dvh]'
          >
            {modules.map((item) => (
              <button
                type='button'
                key={item.key}
                aria-current={selected.key === item.key}
                onClick={() => setModuleKey(item.key)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-lg border border-transparent px-3 py-2 text-left font-medium focus-visible:outline-2 focus-visible:outline-ring hover:bg-muted',
                  selected.key === item.key && 'border-border bg-muted'
                )}
              >
                <span>{item.display_name}</span>
                <span className='shrink-0 text-xs tabular-nums text-muted-foreground'>
                  {item.actions.filter((action) => selection.permissions[action.name]).length}/
                  {item.actions.length}
                </span>
              </button>
            ))}
          </nav>
          <MatrixModule
            module={selected}
            selection={selection}
            disabled={busy}
            showAll={!term || matches(selected.display_name) || matches(selected.key)}
            matches={matches}
            onPermission={(key, value) => {
              setDirty(true);
              setSelection((previous) => ({
                ...previous,
                permissions: { ...previous.permissions, [key]: value }
              }));
            }}
            onField={setField}
          />
        </div>
      ) : (
        <p role='status' className='rounded-xl border p-4 text-muted-foreground'>
          {t('common.noResults')}
        </p>
      )}
    </section>
  );
}

function copySelection(selection: PackageMatrixSelection): PackageMatrixSelection {
  return { permissions: { ...selection.permissions }, fields: { ...selection.fields } };
}

function MatrixModule({
  module,
  selection,
  disabled,
  showAll,
  matches,
  onPermission,
  onField
}: {
  module: PackageMatrixModule;
  selection: PackageMatrixSelection;
  disabled: boolean;
  showAll: boolean;
  matches: (text: string) => boolean;
  onPermission: (key: string, value: boolean) => void;
  onField: (field: PackageFieldLimit, effect: 'view' | 'update', value: boolean) => void;
}) {
  const { t } = useI18n();
  const actions = module.actions.filter(
    (action) => showAll || matches(action.display_name) || matches(action.name)
  );
  const groups = module.field_groups?.length
    ? module.field_groups
    : [{ display_name: t('packages.fields'), fields: module.fields }];
  return (
    <section className='min-w-0 overflow-hidden rounded-xl border bg-card'>
      <header className='border-b px-4 py-3'>
        <h2 className='text-base font-semibold'>{module.display_name}</h2>
        <p className='break-all font-mono text-xs text-muted-foreground'>{module.key}</p>
      </header>
      {actions.length > 0 && (
        <div>
          <h3 className='bg-muted/60 px-4 py-2 text-sm font-semibold'>{t('packages.actions')}</h3>
          {actions.map((action) => (
            <div
              className='flex items-center justify-between gap-3 border-b px-4 py-2.5'
              key={action.name}
            >
              <div className='min-w-0'>
                <div className='font-medium'>{action.display_name}</div>
                <div className='break-all font-mono text-xs text-muted-foreground'>
                  {action.name}
                </div>
              </div>
              <div className='flex shrink-0 flex-wrap items-center justify-end gap-3'>
                {action.is_high_risk && (
                  <Badge variant='destructive'>{t('packages.highRisk')}</Badge>
                )}
                <Checkbox
                  aria-label={action.display_name}
                  checked={Boolean(selection.permissions[action.name])}
                  onCheckedChange={(value) => onPermission(action.name, value)}
                  disabled={disabled}
                />
              </div>
            </div>
          ))}
        </div>
      )}
      {groups.map((group) => {
        const fields = group.fields.filter(
          (field) => showAll || matches(field.display_name) || matches(field.field_key)
        );
        if (!fields.length) return null;
        return (
          <div key={group.display_name}>
            <h3 className='bg-muted/60 px-4 py-2 text-sm font-semibold'>{group.display_name}</h3>
            {fields.map((field) => {
              const label = field.display_name;
              const flags = selection.fields[field.module_key]?.[field.field_key];
              return (
                <div
                  key={field.field_key}
                  className='flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5 last:border-b-0'
                >
                  <div className='min-w-0'>
                    <div className='flex flex-wrap items-center gap-2 font-medium'>
                      {label}
                      {field.is_sensitive && (
                        <Badge variant='destructive'>{t('packages.sensitive')}</Badge>
                      )}
                    </div>
                    <div className='break-all font-mono text-xs text-muted-foreground'>
                      {field.field_key}
                    </div>
                  </div>
                  <div className='flex shrink-0 gap-5 text-sm'>
                    {field.can_view && (
                      <label className='flex items-center gap-2'>
                        <Checkbox
                          aria-label={label + ' · ' + t('packages.allowView')}
                          checked={Boolean(flags?.view)}
                          onCheckedChange={(value) => onField(field, 'view', value)}
                          disabled={disabled}
                        />
                        {t('packages.allowView')}
                      </label>
                    )}
                    {field.can_update && (
                      <label className='flex items-center gap-2'>
                        <Checkbox
                          aria-label={label + ' · ' + t('packages.allowUpdate')}
                          checked={Boolean(flags?.update)}
                          onCheckedChange={(value) => onField(field, 'update', value)}
                          disabled={disabled}
                        />
                        {t('packages.allowUpdate')}
                      </label>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </section>
  );
}
