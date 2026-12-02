'use client';

/* oxlint-disable react/set-state-in-effect -- effects synchronize branch-scoped API snapshots */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import PageContainer from '@core/layout/PageContainer';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
import { Input } from '@shared/components/ui/Input';
import { Skeleton } from '@shared/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@shared/components/ui/Tabs';
import { Textarea } from '@shared/components/ui/Textarea';
import { Icons } from '@shared/components/Icons';
import { cn } from '@shared/lib/utils';
import {
  getAdminPermissionDetail,
  getBranchPermissionModules,
  getEmployeePermissionDetail,
  getEmployeePermissionOverview,
  getPermissionAudit,
  getPermissionContext,
  updateAdminPermissionDetail,
  updateEmployeePermissionDetail,
  type PermissionChanges
} from '@services/api/management/permissions/branchPermissionApi';
import type {
  AdminPermissionDetail,
  BranchPermissionModule,
  EmployeePermissionDetail,
  EmployeePermissionOverview,
  PermissionAuditPage,
  PermissionCapabilities,
  PermissionDecision,
  PermissionItem
} from '@services/api/management/permissions/branchPermissionTypes';

type PermissionTab = 'admin' | 'employee' | 'audit';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Gözlənilməz xəta baş verdi.';
}

function selectClass(): string {
  return 'h-8 rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50';
}

function firstTab(capabilities: PermissionCapabilities): PermissionTab {
  if (capabilities.adminPermissions) return 'admin';
  if (capabilities.employeePermissions) return 'employee';
  return 'audit';
}

export function BranchPermissionsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [branches, setBranches] = useState<Array<{ id: number; name: string; code: string }>>([]);
  const [branchId, setBranchId] = useState<number | null>(null);
  const [capabilities, setCapabilities] = useState<PermissionCapabilities>({
    adminPermissions: false,
    employeePermissions: false,
    audit: false
  });
  const [tab, setTab] = useState<PermissionTab>('employee');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const context = await getPermissionContext();
      setBranches(context.branches);
      setCapabilities(context.capabilities);
      setTab(firstTab(context.capabilities));
      setBranchId(
        context.branches.some((branch) => branch.id === context.selectedBranchId)
          ? context.selectedBranchId
          : (context.branches[0]?.id ?? null)
      );
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const branchSelector = (
    <label className='flex items-center gap-2 text-sm font-medium'>
      <span>Filial</span>
      <select
        className={selectClass()}
        value={branchId ?? ''}
        disabled={loading || branches.length === 0}
        onChange={(event) => setBranchId(Number(event.target.value))}
      >
        {branches.map((branch) => (
          <option key={branch.id} value={branch.id}>
            {branch.name}
            {branch.code ? ` · ${branch.code}` : ''}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <PageContainer
      pageTitle='Filial icazələri'
      pageDescription='Admin, rol və istifadəçi icazələrini filial üzrə idarə edin.'
      pageHeaderAction={branchSelector}
      isLoading={loading}
    >
      {error ? (
        <ErrorState message={error} retry={load} />
      ) : branchId === null ? (
        <EmptyState
          title='Əlçatan filial yoxdur'
          description='Bu hesab üçün idarə edilə bilən filial tapılmadı.'
        />
      ) : (
        <Tabs value={tab} onValueChange={(value) => setTab(value as PermissionTab)}>
          <TabsList variant='line' className='mb-4'>
            {capabilities.adminPermissions && (
              <TabsTrigger value='admin'>Admin icazələri</TabsTrigger>
            )}
            {capabilities.employeePermissions && (
              <TabsTrigger value='employee'>Əməkdaş icazələri</TabsTrigger>
            )}
            {capabilities.audit && <TabsTrigger value='audit'>Tarixçə</TabsTrigger>}
          </TabsList>
          {capabilities.adminPermissions && (
            <TabsContent value='admin'>
              <AdminPermissions branchId={branchId} />
            </TabsContent>
          )}
          {capabilities.employeePermissions && (
            <TabsContent value='employee'>
              <EmployeePermissions branchId={branchId} />
            </TabsContent>
          )}
          {capabilities.audit && (
            <TabsContent value='audit'>
              <PermissionAudit branchId={branchId} />
            </TabsContent>
          )}
        </Tabs>
      )}
    </PageContainer>
  );
}

function AdminPermissions({ branchId }: { branchId: number }) {
  const [modules, setModules] = useState<BranchPermissionModule[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminPermissionDetail | null>(null);
  const [decisions, setDecisions] = useState<PermissionChanges>({ actions: {}, options: {} });
  const [active, setActive] = useState(false);
  const [reason, setReason] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadModules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getBranchPermissionModules(branchId);
      setModules(result.modules);
      setSelectedId((current) =>
        result.modules.some((module) => module.id === current)
          ? current
          : (result.modules.find((module) => module.active)?.id ?? result.modules[0]?.id ?? null)
      );
    } catch (reasonValue) {
      setError(errorMessage(reasonValue));
    } finally {
      setLoading(false);
    }
  }, [branchId]);

  useEffect(() => {
    setSelectedId(null);
    setDetail(null);
    void loadModules();
  }, [loadModules]);

  const loadDetail = useCallback(async () => {
    if (selectedId === null) return;
    setLoading(true);
    setError(null);
    try {
      const next = await getAdminPermissionDetail(branchId, selectedId);
      setDetail(next);
      setActive(next.active);
      setReason('');
      setDecisions(toChanges(next.items.actions, next.items.options));
    } catch (reasonValue) {
      setError(errorMessage(reasonValue));
    } finally {
      setLoading(false);
    }
  }, [branchId, selectedId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return query
      ? modules.filter((module) =>
          `${module.name} ${module.key}`.toLocaleLowerCase().includes(query)
        )
      : modules;
  }, [modules, search]);

  async function save() {
    if (!detail) return;
    if (!active && detail.active && !reason.trim()) {
      toast.error('Modulu bağlamaq üçün səbəb yazın.');
      return;
    }
    setSaving(true);
    try {
      await updateAdminPermissionDetail(branchId, detail.module.id, {
        active,
        revision: detail.revision,
        changes: decisions,
        reason: reason.trim() || undefined
      });
      toast.success('Admin icazələri yadda saxlanıldı.');
      await Promise.all([loadModules(), loadDetail()]);
    } catch (reasonValue) {
      toast.error(errorMessage(reasonValue));
    } finally {
      setSaving(false);
    }
  }

  return (
    <PermissionLayout
      search={search}
      onSearch={setSearch}
      modules={filtered}
      selectedId={selectedId}
      onSelect={setSelectedId}
      loading={loading}
      error={error}
      retry={loadModules}
      moduleMeta={(module) => (module.active ? 'Aktiv' : 'Aktiv deyil')}
    >
      {detail && (
        <PermissionEditor
          title={detail.module.name}
          description={`Filial Admin-i üçün əməliyyat və sahə icazələri · rejim: ${detail.mode}`}
          items={detail.items}
          decisions={decisions}
          onDecision={setDecision(setDecisions)}
          disabled={saving}
          headerAction={
            <label className='flex items-center gap-2 text-sm'>
              <input
                type='checkbox'
                checked={active}
                onChange={(event) => setActive(event.target.checked)}
              />
              Modul aktivdir
            </label>
          }
          footer={
            <div className='flex flex-col gap-3'>
              {!active && detail.active && (
                <Textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder='Modulun bağlanma səbəbi'
                />
              )}
              <Button onClick={save} disabled={saving} className='self-end'>
                {saving && <Icons.spinner className='animate-spin' />}
                Dəyişiklikləri yadda saxla
              </Button>
            </div>
          }
        />
      )}
    </PermissionLayout>
  );
}

function EmployeePermissions({ branchId }: { branchId: number }) {
  const [kind, setKind] = useState<'role' | 'user'>('role');
  const [overview, setOverview] = useState<EmployeePermissionOverview | null>(null);
  const [targetId, setTargetId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<EmployeePermissionDetail | null>(null);
  const [decisions, setDecisions] = useState<PermissionChanges>({ actions: {}, options: {} });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(
    async (requestedTarget?: number) => {
      setLoading(true);
      setError(null);
      try {
        const next = await getEmployeePermissionOverview(branchId, kind, requestedTarget);
        setOverview(next);
        setTargetId(next.targetId);
        setSelectedId((current) =>
          next.modules.some((module) => module.id === current)
            ? current
            : (next.modules.find((module) => module.hasAccess)?.id ?? next.modules[0]?.id ?? null)
        );
      } catch (reasonValue) {
        setError(errorMessage(reasonValue));
      } finally {
        setLoading(false);
      }
    },
    [branchId, kind]
  );

  useEffect(() => {
    setOverview(null);
    setTargetId(null);
    setSelectedId(null);
    setDetail(null);
    void loadOverview();
  }, [loadOverview]);

  const loadDetail = useCallback(async () => {
    if (targetId === null || selectedId === null) {
      setDetail(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const next = await getEmployeePermissionDetail(branchId, kind, targetId, selectedId);
      setDetail(next);
      setDecisions(toChanges(next.items.actions, next.items.options));
    } catch (reasonValue) {
      setError(errorMessage(reasonValue));
    } finally {
      setLoading(false);
    }
  }, [branchId, kind, selectedId, targetId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const modules = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const all = overview?.modules ?? [];
    return query
      ? all.filter((module) => `${module.name} ${module.key}`.toLocaleLowerCase().includes(query))
      : all;
  }, [overview, search]);

  async function save() {
    if (!detail) return;
    setSaving(true);
    try {
      await updateEmployeePermissionDetail(
        branchId,
        kind,
        detail.targetId,
        detail.module.id,
        detail.revision,
        decisions
      );
      toast.success('Əməkdaş icazələri yadda saxlanıldı.');
      await Promise.all([loadOverview(detail.targetId), loadDetail()]);
    } catch (reasonValue) {
      toast.error(errorMessage(reasonValue));
    } finally {
      setSaving(false);
    }
  }

  const controls = (
    <div className='flex flex-wrap items-center gap-2'>
      <div className='inline-flex rounded-lg border p-0.5'>
        {(['role', 'user'] as const).map((value) => (
          <Button
            key={value}
            size='sm'
            variant={kind === value ? 'secondary' : 'ghost'}
            onClick={() => setKind(value)}
          >
            {value === 'role' ? 'Rol' : 'İstifadəçi'}
          </Button>
        ))}
      </div>
      <select
        className={selectClass()}
        value={targetId ?? ''}
        disabled={!overview?.targets.length}
        onChange={(event) => void loadOverview(Number(event.target.value))}
      >
        {(overview?.targets ?? []).map((target) => (
          <option key={target.id} value={target.id}>
            {target.name}
            {target.roles.length ? ` · ${target.roles.join(', ')}` : ''}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className='space-y-4'>
      {controls}
      {overview && (!overview.installed || overview.mode !== 'enforced') && (
        <div className='rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300'>
          Filialın yeni icazə rejimi aktiv deyil. İcazələr göstərilir, lakin dəyişikliklər
          bloklanır.
        </div>
      )}
      {overview?.targets.length === 0 ? (
        <EmptyState
          title='Əməkdaş tapılmadı'
          description='Bu filial üçün idarə edilə bilən rol və ya istifadəçi yoxdur.'
        />
      ) : (
        <PermissionLayout
          search={search}
          onSearch={setSearch}
          modules={modules}
          selectedId={selectedId}
          onSelect={setSelectedId}
          loading={loading}
          error={error}
          retry={() => loadOverview(targetId ?? undefined)}
          moduleMeta={(module) =>
            `${module.allowedActions ?? 0}/${module.totalActions ?? 0} əməliyyat`
          }
        >
          {detail && (
            <PermissionEditor
              title={detail.module.name}
              description={`Seçilmiş ${kind === 'role' ? 'rol' : 'istifadəçi'} üçün filial icazələri`}
              items={detail.items}
              decisions={decisions}
              onDecision={setDecision(setDecisions)}
              disabled={saving || !detail.installed || detail.mode !== 'enforced'}
              footer={
                <Button
                  onClick={save}
                  disabled={saving || !detail.installed || detail.mode !== 'enforced'}
                  className='ml-auto'
                >
                  {saving && <Icons.spinner className='animate-spin' />}
                  Dəyişiklikləri yadda saxla
                </Button>
              }
            />
          )}
        </PermissionLayout>
      )}
    </div>
  );
}

function PermissionLayout({
  search,
  onSearch,
  modules,
  selectedId,
  onSelect,
  loading,
  error,
  retry,
  moduleMeta,
  children
}: {
  search: string;
  onSearch: (value: string) => void;
  modules: BranchPermissionModule[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  loading: boolean;
  error: string | null;
  retry: () => void | Promise<void>;
  moduleMeta: (module: BranchPermissionModule) => string;
  children: React.ReactNode;
}) {
  if (error) return <ErrorState message={error} retry={retry} />;
  return (
    <div className='grid min-h-[520px] gap-4 lg:grid-cols-[290px_minmax(0,1fr)]'>
      <Card className='min-h-0'>
        <CardHeader className='border-b'>
          <CardTitle>Modullar</CardTitle>
          <CardDescription>{modules.length} modul</CardDescription>
        </CardHeader>
        <CardContent className='flex min-h-0 flex-1 flex-col gap-3'>
          <div className='relative'>
            <Icons.search className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              placeholder='Modul axtar...'
              className='pl-8'
            />
          </div>
          <div className='min-h-0 flex-1 space-y-1 overflow-y-auto pr-1'>
            {loading && modules.length === 0
              ? Array.from({ length: 8 }, (_, index) => (
                  <Skeleton key={index} className='h-12 w-full' />
                ))
              : modules.map((module) => (
                  <button
                    key={module.id}
                    type='button'
                    onClick={() => onSelect(module.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors',
                      selectedId === module.id
                        ? 'bg-primary text-primary-foreground'
                        : 'hover:bg-muted'
                    )}
                  >
                    <span className='min-w-0'>
                      <span className='block truncate font-medium'>{module.name}</span>
                      <span
                        className={cn(
                          'block truncate text-xs',
                          selectedId === module.id
                            ? 'text-primary-foreground/70'
                            : 'text-muted-foreground'
                        )}
                      >
                        {moduleMeta(module)}
                      </span>
                    </span>
                    <Icons.chevronRight className='size-4 shrink-0' />
                  </button>
                ))}
          </div>
        </CardContent>
      </Card>
      <div className='min-w-0'>
        {loading && !children ? <PermissionEditorSkeleton /> : children}
        {!loading && !children && (
          <EmptyState
            title='Modul seçin'
            description='İcazələri redaktə etmək üçün soldan modul seçin.'
          />
        )}
      </div>
    </div>
  );
}

function PermissionEditor({
  title,
  description,
  items,
  decisions,
  onDecision,
  disabled,
  headerAction,
  footer
}: {
  title: string;
  description: string;
  items: { actions: PermissionItem[]; options: PermissionItem[] };
  decisions: PermissionChanges;
  onDecision: (type: 'actions' | 'options', id: number, value: PermissionDecision) => void;
  disabled: boolean;
  headerAction?: React.ReactNode;
  footer: React.ReactNode;
}) {
  const optionsByAction = useMemo(() => {
    const grouped = new Map<number, PermissionItem[]>();
    for (const option of items.options) {
      const key = option.actionId ?? 0;
      grouped.set(key, [...(grouped.get(key) ?? []), option]);
    }
    return grouped;
  }, [items.options]);

  return (
    <Card>
      <CardHeader className='border-b'>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        {headerAction && <CardAction>{headerAction}</CardAction>}
      </CardHeader>
      <CardContent className='space-y-3'>
        {items.actions.length === 0 ? (
          <EmptyState
            title='İcazə yoxdur'
            description='Bu modulda idarə edilə bilən əməliyyat tapılmadı.'
          />
        ) : (
          items.actions.map((action) => (
            <div key={action.id} className='rounded-lg border'>
              <PermissionRow
                item={action}
                value={decisions.actions[String(action.id)] ?? 'inherit'}
                onChange={(value) => onDecision('actions', action.id, value)}
                disabled={disabled}
              />
              {(optionsByAction.get(action.id) ?? []).length > 0 && (
                <div className='border-t bg-muted/20 px-3 py-2 pl-8'>
                  {(optionsByAction.get(action.id) ?? []).map((option) => (
                    <PermissionRow
                      key={option.id}
                      item={option}
                      value={decisions.options[String(option.id)] ?? 'inherit'}
                      onChange={(value) => onDecision('options', option.id, value)}
                      disabled={disabled}
                      compact
                    />
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </CardContent>
      <div className='border-t bg-muted/30 px-4 py-3'>{footer}</div>
    </Card>
  );
}

function PermissionRow({
  item,
  value,
  onChange,
  disabled,
  compact = false
}: {
  item: PermissionItem;
  value: PermissionDecision;
  onChange: (value: PermissionDecision) => void;
  disabled: boolean;
  compact?: boolean;
}) {
  const blocked = disabled || !item.selectable;
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 px-3',
        compact ? 'py-2' : 'py-3'
      )}
    >
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className='font-medium'>{item.label || `#${item.id}`}</span>
          <Badge variant={item.allowed ? 'default' : 'secondary'}>
            {item.allowed ? 'Açıq' : 'Bağlı'}
          </Badge>
        </div>
        {(item.reason || item.preview) && (
          <p className='mt-1 text-xs text-muted-foreground'>{item.reason || item.preview}</p>
        )}
      </div>
      <select
        className={selectClass()}
        value={value}
        disabled={blocked}
        onChange={(event) => onChange(event.target.value as PermissionDecision)}
        aria-label={`${item.label} qərarı`}
      >
        <option value='inherit'>Ümumi qaydanı istifadə et</option>
        <option value='allow'>İcazə ver</option>
        <option value='deny'>Qadağan et</option>
      </select>
    </div>
  );
}

function PermissionAudit({ branchId }: { branchId: number }) {
  const [data, setData] = useState<PermissionAuditPage | null>(null);
  const [page, setPage] = useState(1);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getPermissionAudit(branchId, { page, search: search || undefined }));
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, [branchId, page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card>
      <CardHeader className='border-b'>
        <CardTitle>Dəyişiklik tarixçəsi</CardTitle>
        <CardDescription>Filial icazələrində edilmiş auditli dəyişikliklər.</CardDescription>
        <CardAction>
          <div className='flex gap-2'>
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return;
                setPage(1);
                setSearch(draft.trim());
              }}
              placeholder='Tarixçədə axtar...'
            />
            <Button
              type='button'
              variant='outline'
              onClick={() => {
                setPage(1);
                setSearch(draft.trim());
              }}
            >
              Axtar
            </Button>
          </div>
        </CardAction>
      </CardHeader>
      <CardContent>
        {error ? (
          <ErrorState message={error} retry={load} />
        ) : loading && !data ? (
          <PermissionEditorSkeleton />
        ) : data?.rows.length ? (
          <div className='overflow-x-auto'>
            <table className='w-full text-left text-sm'>
              <thead className='border-b text-muted-foreground'>
                <tr>
                  <th className='px-3 py-2 font-medium'>Tarix</th>
                  <th className='px-3 py-2 font-medium'>İcraçı</th>
                  <th className='px-3 py-2 font-medium'>Əməliyyat</th>
                  <th className='px-3 py-2 font-medium'>Hədəf</th>
                  <th className='px-3 py-2 font-medium'>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id} className='border-b last:border-0'>
                    <td className='px-3 py-3 whitespace-nowrap'>
                      {row.createdAt ? new Date(row.createdAt).toLocaleString('az-AZ') : '—'}
                    </td>
                    <td className='px-3 py-3'>{row.actor || '—'}</td>
                    <td className='px-3 py-3'>
                      <div className='font-medium'>{row.action}</div>
                      {row.summary && (
                        <div className='text-xs text-muted-foreground'>{row.summary}</div>
                      )}
                    </td>
                    <td className='px-3 py-3'>
                      {row.targetType}
                      {row.targetId ? ` #${row.targetId}` : ''}
                    </td>
                    <td className='px-3 py-3'>
                      <Badge variant={row.status === 'success' ? 'default' : 'destructive'}>
                        {row.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title='Tarixçə boşdur'
            description='Bu filial üçün icazə dəyişikliyi qeydə alınmayıb.'
          />
        )}
      </CardContent>
      {data && data.lastPage > 1 && (
        <div className='flex items-center justify-between border-t px-4 py-3 text-sm'>
          <span>
            {data.total} qeyd · səhifə {data.page}/{data.lastPage}
          </span>
          <div className='flex gap-2'>
            <Button
              variant='outline'
              size='sm'
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => value - 1)}
            >
              Əvvəlki
            </Button>
            <Button
              variant='outline'
              size='sm'
              disabled={page >= data.lastPage || loading}
              onClick={() => setPage((value) => value + 1)}
            >
              Növbəti
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function toChanges(actions: PermissionItem[], options: PermissionItem[]): PermissionChanges {
  return {
    actions: Object.fromEntries(actions.map((item) => [String(item.id), item.decision])),
    options: Object.fromEntries(options.map((item) => [String(item.id), item.decision]))
  };
}

function setDecision(
  setChanges: React.Dispatch<React.SetStateAction<PermissionChanges>>
): (type: 'actions' | 'options', id: number, value: PermissionDecision) => void {
  return (type, id, value) =>
    setChanges((current) => ({ ...current, [type]: { ...current[type], [String(id)]: value } }));
}

function PermissionEditorSkeleton() {
  return (
    <div className='space-y-3'>
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className='h-16 w-full' />
      ))}
    </div>
  );
}

function ErrorState({ message, retry }: { message: string; retry: () => void | Promise<void> }) {
  return (
    <div role='alert' className='rounded-lg border border-destructive/40 bg-destructive/5 p-4'>
      <p className='font-medium text-destructive'>Məlumat yüklənmədi</p>
      <p className='mt-1 text-sm text-muted-foreground'>{message}</p>
      <Button variant='outline' size='sm' className='mt-3' onClick={() => void retry()}>
        <Icons.refresh /> Yenilə
      </Button>
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className='flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center'>
      <Icons.lock className='mb-3 size-8 text-muted-foreground' />
      <p className='font-medium'>{title}</p>
      <p className='mt-1 max-w-md text-sm text-muted-foreground'>{description}</p>
    </div>
  );
}
