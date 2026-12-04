'use client';

/* oxlint-disable react/set-state-in-effect -- effects synchronize branch-scoped API snapshots */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import PageContainer from '@core/layout/PageContainer';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { useAccess } from '@core/access/AccessProvider';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { Skeleton } from '@shared/components/ui/Skeleton';
import { Switch } from '@shared/components/ui/Switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@shared/components/ui/Tabs';
import { Textarea } from '@shared/components/ui/Textarea';
import { Icons } from '@shared/components/Icons';
import { cn } from '@shared/lib/utils';
import {
  activatePermissionRollout,
  getAdminPermissionDetail,
  getBranchPermissionModules,
  getEmployeePermissionDetail,
  getEmployeePermissionOverview,
  getPermissionAudit,
  getPermissionContext,
  getPermissionRollout,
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
  PermissionDependency,
  PermissionDecision,
  PermissionItem,
  PermissionItems,
  PermissionRolloutStatus
} from '@services/api/management/permissions/branchPermissionTypes';
import { groupPermissionModules } from './permissionModuleNavigation';

type PermissionTab = 'admin' | 'employee' | 'audit';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Gözlənilməz xəta baş verdi.';
}

function firstTab(capabilities: PermissionCapabilities): PermissionTab {
  if (capabilities.adminPermissions) return 'admin';
  if (capabilities.employeePermissions) return 'employee';
  return 'audit';
}

function policyModeLabel(mode: string): string {
  if (mode === 'enforced') return 'Aktiv icazə rejimi';
  if (mode === 'shadow') return 'Yoxlama rejimi';
  return 'Keçid rejimi';
}

export function BranchPermissionsPage() {
  const { selectedBranch } = usePosBranch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [capabilities, setCapabilities] = useState<PermissionCapabilities>({
    adminPermissions: false,
    employeePermissions: false,
    audit: false
  });
  const [tab, setTab] = useState<PermissionTab>('employee');
  const [rootDependency, setRootDependency] = useState<PermissionDependency | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const context = await getPermissionContext();
      setCapabilities(context.capabilities);
      setTab(firstTab(context.capabilities));
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <PageContainer
      pageTitle='Filial icazələri'
      pageDescription='Filialın kök, rol və istifadəçi icazələrini mərhələli idarə edin.'
      isLoading={loading}
    >
      {error ? (
        <ErrorState message={error} retry={load} />
      ) : (
        <Tabs value={tab} onValueChange={(value) => setTab(value as PermissionTab)}>
          <TabsList variant='line' className='mb-4'>
            {capabilities.adminPermissions && (
              <TabsTrigger value='admin'>Filial icazələri</TabsTrigger>
            )}
            {capabilities.employeePermissions && (
              <TabsTrigger value='employee'>Əməkdaş icazələri</TabsTrigger>
            )}
            {capabilities.audit && <TabsTrigger value='audit'>Tarixçə</TabsTrigger>}
          </TabsList>
          {capabilities.adminPermissions && (
            <TabsContent value='admin'>
              <AdminPermissions
                branchId={selectedBranch.id}
                requestedDependency={rootDependency}
                onDependencyOpened={() => setRootDependency(null)}
              />
            </TabsContent>
          )}
          {capabilities.employeePermissions && (
            <TabsContent value='employee'>
              <EmployeePermissions
                branchId={selectedBranch.id}
                onOpenBranchPermissions={() => setTab('admin')}
                onOpenRootDependency={(dependency) => {
                  setRootDependency(dependency);
                  setTab('admin');
                }}
              />
            </TabsContent>
          )}
          {capabilities.audit && (
            <TabsContent value='audit'>
              <PermissionAudit branchId={selectedBranch.id} />
            </TabsContent>
          )}
        </Tabs>
      )}
    </PageContainer>
  );
}

function AdminPermissions({
  branchId,
  requestedDependency,
  onDependencyOpened
}: {
  branchId: number;
  requestedDependency: PermissionDependency | null;
  onDependencyOpened: () => void;
}) {
  const { reload: reloadAccess } = useAccess();
  const [modules, setModules] = useState<BranchPermissionModule[]>([]);
  const [rollout, setRollout] = useState<PermissionRolloutStatus | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [focusDependency, setFocusDependency] = useState<PermissionDependency | null>(null);
  const [detail, setDetail] = useState<AdminPermissionDetail | null>(null);
  const [decisions, setDecisions] = useState<PermissionChanges>({ actions: {}, options: {} });
  const [active, setActive] = useState(false);
  const [expiresAt, setExpiresAt] = useState('');
  const [reason, setReason] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activating, setActivating] = useState(false);
  const [confirmActivation, setConfirmActivation] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadModules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [result, rolloutStatus] = await Promise.all([
        getBranchPermissionModules(branchId),
        getPermissionRollout(branchId)
      ]);
      setModules(result.modules);
      setRollout(rolloutStatus);
      setSelectedId((current) =>
        result.modules.some((module) => module.id === current) ? current : null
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
    setFocusDependency(null);
    void loadModules();
  }, [loadModules]);

  useEffect(() => {
    if (!requestedDependency || modules.length === 0) return;
    if (!modules.some((module) => module.id === requestedDependency.moduleId)) {
      toast.error('Asılı icazənin modulu filial kataloqunda tapılmadı.');
      onDependencyOpened();
      return;
    }
    if (selectedId !== requestedDependency.moduleId) {
      setDetail(null);
      setSelectedId(requestedDependency.moduleId);
    }
    setFocusDependency(requestedDependency);
    onDependencyOpened();
  }, [modules, onDependencyOpened, requestedDependency, selectedId]);

  const loadDetail = useCallback(async () => {
    if (selectedId === null) return;
    setLoading(true);
    setError(null);
    try {
      const next = await getAdminPermissionDetail(branchId, selectedId);
      setDetail(next);
      setActive(next.active);
      setExpiresAt(next.expiresAt ?? '');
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
        changes: active ? decisions : { actions: {}, options: {} },
        reason: reason.trim() || undefined,
        expiresAt: active ? expiresAt || null : undefined
      });
      toast.success('Filial icazələri yadda saxlanıldı.');
      await Promise.all([loadModules(), loadDetail(), reloadAccess()]);
    } catch (reasonValue) {
      toast.error(errorMessage(reasonValue));
    } finally {
      setSaving(false);
    }
  }

  async function activateRollout() {
    if (!rollout?.canActivate || !rollout.proposalHash) return;
    setActivating(true);
    try {
      const next = await activatePermissionRollout(branchId, rollout);
      setRollout(next);
      setConfirmActivation(false);
      toast.success('Filialın yeni icazə rejimi aktivləşdirildi.');
      await Promise.all([loadModules(), reloadAccess()]);
    } catch (reasonValue) {
      toast.error(errorMessage(reasonValue));
      await loadModules();
    } finally {
      setActivating(false);
    }
  }

  return (
    <>
      {rollout && rollout.mode !== 'enforced' && (
        <PermissionRolloutPanel
          status={rollout}
          activating={activating}
          onActivate={() => setConfirmActivation(true)}
          onOpenModule={(moduleId) => {
            setFocusDependency(null);
            setSelectedId(moduleId);
          }}
        />
      )}
      <ModuleCardGrid
        search={search}
        onSearch={setSearch}
        modules={filtered}
        totalCount={modules.length}
        onSelect={(moduleId) => {
          setFocusDependency(null);
          setSelectedId(moduleId);
        }}
        loading={loading && modules.length === 0}
        error={error}
        retry={loadModules}
        scopeLabel='Filialın kök icazələri'
      />
      <Dialog
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            setDetail(null);
          }
        }}
      >
        <DialogContent className='max-h-[min(92vh,900px)] max-w-5xl grid-rows-[minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-5xl'>
          {loading && !detail ? (
            <PermissionModalSkeleton />
          ) : detail ? (
            <PermissionEditor
              title={detail.module.name}
              description={`Filialın kök icazələri · ${policyModeLabel(detail.mode)}`}
              items={detail.items}
              decisions={decisions}
              onDecision={setDecision(setDecisions)}
              focusDependency={focusDependency}
              onNavigateDependency={(dependency) => {
                if (detail.module.id !== dependency.moduleId) {
                  setDetail(null);
                  setSelectedId(dependency.moduleId);
                }
                setFocusDependency(dependency);
              }}
              disabled={saving || !active}
              rootMode
              settings={
                <div className='space-y-3'>
                  {detail.mode !== 'enforced' && (
                    <div className='flex gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200'>
                      <Icons.info className='mt-0.5 size-4 shrink-0' />
                      <p>
                        Bu filial {policyModeLabel(detail.mode).toLocaleLowerCase()}ndədir. Filialın
                        kök seçimlərini hazırlamaq mümkündür; rol və istifadəçi qaydaları aktiv
                        rejimə keçəndən sonra tətbiq olunur.
                      </p>
                    </div>
                  )}
                  <div className='grid gap-4 rounded-xl border bg-card p-4 md:grid-cols-[1fr_240px]'>
                    <div className='flex items-start gap-3'>
                      <Switch checked={active} onCheckedChange={setActive} className='mt-0.5' />
                      <div>
                        <p className='font-medium'>Modulu bu filialda aç</p>
                        <p className='mt-1 text-xs text-muted-foreground'>
                          Modul bağlı olduqda seçilmiş icazələr saxlanılır, istifadəsi dayandırılır.
                        </p>
                      </div>
                    </div>
                    <label htmlFor='admin-module-expires-at' className='space-y-1.5 text-sm'>
                      <span className='font-medium'>Bitmə tarixi</span>
                      <Input
                        id='admin-module-expires-at'
                        type='date'
                        value={expiresAt}
                        disabled={!active}
                        onChange={(event) => setExpiresAt(event.target.value)}
                      />
                    </label>
                  </div>
                  {!active && (
                    <div className='flex gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200'>
                      <Icons.lock className='mt-0.5 size-4 shrink-0' />
                      <p>
                        Modul filialda bağlıdır. İcazələri dəyişmək üçün əvvəl modulu aktiv edin.
                        Mövcud seçimlər silinmir və modul yenidən açıldıqda bərpa olunur.
                      </p>
                    </div>
                  )}
                </div>
              }
              footer={
                <div className='flex w-full flex-col gap-3'>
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
          ) : null}
        </DialogContent>
      </Dialog>
      <Dialog open={confirmActivation} onOpenChange={setConfirmActivation}>
        <DialogContent className='max-w-lg'>
          <DialogHeader>
            <DialogTitle>Aktiv icazə rejiminə keçilsin?</DialogTitle>
            <DialogDescription>
              Mövcud filial, rol və istifadəçi seçimləri silinməyəcək. Aktivləşdirmədən sonra
              girişlər filial → Admin → əməkdaş zəncirinə əsasən hesablanacaq.
            </DialogDescription>
          </DialogHeader>
          <div className='rounded-xl border bg-muted/30 p-4 text-sm'>
            <div className='flex items-center justify-between gap-3'>
              <span>Tamamlanmamış kök qərarı</span>
              <Badge variant='secondary'>{rollout?.unresolvedCount ?? 0}</Badge>
            </div>
            <div className='mt-2 flex items-center justify-between gap-3'>
              <span>Saxlanılan köhnə şəxsi icazə</span>
              <Badge variant='secondary'>{rollout?.legacyPersonalAllows ?? 0}</Badge>
            </div>
          </div>
          <DialogFooter>
            <Button variant='outline' onClick={() => setConfirmActivation(false)}>
              Ləğv et
            </Button>
            <Button onClick={activateRollout} disabled={activating || !rollout?.canActivate}>
              {activating && <Icons.spinner className='animate-spin' />}
              Bəli, aktivləşdir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function PermissionRolloutPanel({
  status,
  activating,
  onActivate,
  onOpenModule
}: {
  status: PermissionRolloutStatus;
  activating: boolean;
  onActivate: () => void;
  onOpenModule: (moduleId: number) => void;
}) {
  return (
    <div className='mb-4 overflow-hidden rounded-2xl border border-amber-500/35 bg-amber-500/[0.07]'>
      <div className='flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:justify-between'>
        <div className='flex min-w-0 gap-3'>
          <span className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300'>
            <Icons.warning className='size-5' />
          </span>
          <div>
            <div className='flex flex-wrap items-center gap-2'>
              <h2 className='font-semibold'>Filialın aktiv icazə rejimini tamamla</h2>
              <Badge variant='outline'>{policyModeLabel(status.mode)}</Badge>
            </div>
            <p className='mt-1 max-w-3xl text-sm text-muted-foreground'>
              Əvvəl filialın bütün kök icazələrinə açıq və ya bağlı qərarı verin. Sonra təhlükəsiz
              aktivləşdirmə filial → Admin → əməkdaş zəncirini işə salacaq.
            </p>
            <div className='mt-3 flex flex-wrap gap-2 text-xs'>
              <Badge variant={status.unresolvedCount === 0 ? 'default' : 'secondary'}>
                {status.unresolvedCount} tamamlanmamış kök qərarı
              </Badge>
              <Badge variant='secondary'>
                {status.legacyPersonalAllows} saxlanılan köhnə şəxsi icazə
              </Badge>
            </div>
          </div>
        </div>
        <Button
          className='shrink-0'
          disabled={!status.canActivate || activating}
          onClick={onActivate}
        >
          {activating ? <Icons.spinner className='animate-spin' /> : <Icons.circleCheck />}
          Aktiv rejimə keç
        </Button>
      </div>
      {(status.unresolvedModules.length > 0 || status.blockers.length > 0) && (
        <div className='border-t border-amber-500/20 bg-background/45 px-4 py-3'>
          {status.unresolvedModules.length > 0 && (
            <div className='flex flex-wrap items-center gap-2'>
              <span className='text-xs font-medium text-muted-foreground'>
                Tamamlanmalı modullar:
              </span>
              {status.unresolvedModules.map((module) => (
                <Button
                  key={module.id}
                  type='button'
                  variant='outline'
                  size='sm'
                  className='h-7 gap-1.5'
                  onClick={() => onOpenModule(module.id)}
                >
                  {module.name}
                  <Badge variant='secondary' className='h-4 px-1 text-[10px]'>
                    {module.count}
                  </Badge>
                  <Icons.arrowRight className='size-3' />
                </Button>
              ))}
            </div>
          )}
          {status.blockers.length > 0 && (
            <ul className='mt-2 space-y-1 text-xs text-amber-800 dark:text-amber-200'>
              {status.blockers.map((blocker) => (
                <li key={blocker}>• {blocker}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function EmployeePermissions({
  branchId,
  onOpenBranchPermissions,
  onOpenRootDependency
}: {
  branchId: number;
  onOpenBranchPermissions: () => void;
  onOpenRootDependency: (dependency: PermissionDependency) => void;
}) {
  const { reload: reloadAccess } = useAccess();
  const [kind, setKind] = useState<'role' | 'user'>('role');
  const [overview, setOverview] = useState<EmployeePermissionOverview | null>(null);
  const [targetId, setTargetId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [focusDependency, setFocusDependency] = useState<PermissionDependency | null>(null);
  const [pendingDependency, setPendingDependency] = useState<PermissionDependency | null>(null);
  const [detail, setDetail] = useState<EmployeePermissionDetail | null>(null);
  const [decisions, setDecisions] = useState<PermissionChanges>({ actions: {}, options: {} });
  const [search, setSearch] = useState('');
  const [targetSearch, setTargetSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(
    async (requestedTarget?: number): Promise<EmployeePermissionOverview | null> => {
      setLoading(true);
      setError(null);
      try {
        const next = await getEmployeePermissionOverview(branchId, kind, requestedTarget);
        setOverview(next);
        setTargetId(next.targetId);
        setSelectedId((current) =>
          next.modules.some((module) => module.id === current) ? current : null
        );
        return next;
      } catch (reasonValue) {
        setError(errorMessage(reasonValue));
        return null;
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
    setFocusDependency(null);
    void loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!overview || !pendingDependency) return;
    if (overview.modules.some((module) => module.id === pendingDependency.moduleId)) {
      setDetail(null);
      setSelectedId(pendingDependency.moduleId);
      setFocusDependency(pendingDependency);
      setPendingDependency(null);
      toast.info('Asılı icazənin yerləşdiyi səviyyəyə keçildi. Əvvəl onu açın.');
      return;
    }
    if (overview.targetScope === 'branch') {
      const dependency = pendingDependency;
      setPendingDependency(null);
      onOpenRootDependency(dependency);
      toast.info('Asılı icazə əvvəl filialın kök icazələrində açılmalıdır.');
    }
  }, [onOpenRootDependency, overview, pendingDependency]);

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
  const targets = useMemo(() => {
    const query = targetSearch.trim().toLocaleLowerCase();
    const all = overview?.targets ?? [];
    return query
      ? all.filter((target) =>
          `${target.name} ${target.roles.join(' ')}`.toLocaleLowerCase().includes(query)
        )
      : all;
  }, [overview, targetSearch]);
  const selectedTarget = overview?.targets.find((target) => target.id === targetId) ?? null;

  const pendingChanges = detail ? changedEmployeeDecisions(detail.items, decisions) : {};

  async function save() {
    if (!detail || saving || Object.keys(pendingChanges).length === 0) return;
    setSaving(true);
    try {
      await updateEmployeePermissionDetail(
        branchId,
        kind,
        detail.targetId,
        detail.module.id,
        detail.revision,
        pendingChanges
      );
      toast.success('Əməkdaş icazələri yadda saxlanıldı.');
      await Promise.all([loadOverview(detail.targetId), loadDetail(), reloadAccess()]);
    } catch (reasonValue) {
      toast.error(errorMessage(reasonValue));
    } finally {
      setSaving(false);
    }
  }

  function navigateEmployeeDependency(dependency: PermissionDependency) {
    if (!overview) return;
    if (overview.modules.some((module) => module.id === dependency.moduleId)) {
      if (selectedId !== dependency.moduleId) {
        setDetail(null);
        setSelectedId(dependency.moduleId);
      }
      setFocusDependency(dependency);
      toast.info('Əvvəl göstərilən asılı icazəni açın.');
      return;
    }

    if (overview.targetScope === 'branch') {
      onOpenRootDependency(dependency);
      toast.info('Asılı icazə əvvəl filialın kök icazələrində açılmalıdır.');
      return;
    }

    setPendingDependency(dependency);
    if (kind === 'role') {
      const admin = overview.targets.find((target) => target.name.toLocaleLowerCase() === 'admin');
      if (admin) {
        setSelectedId(null);
        setDetail(null);
        void loadOverview(admin.id);
        return;
      }
    }
    setKind('role');
  }

  return (
    <div className='space-y-4'>
      {overview && (!overview.installed || overview.mode !== 'enforced') && (
        <div className='flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between dark:text-amber-200'>
          <div className='flex gap-2'>
            <Icons.warning className='mt-0.5 size-4 shrink-0' />
            <span>
              Filialın yeni icazə rejimi aktiv deyil. Kök qərarları tamamlayıb rejimi
              aktivləşdirdikdən sonra rol və istifadəçi dəyişiklikləri açılacaq.
            </span>
          </div>
          <Button
            size='sm'
            variant='outline'
            className='shrink-0'
            onClick={onOpenBranchPermissions}
          >
            Filial icazələrinə keç
            <Icons.arrowRight className='size-3.5' />
          </Button>
        </div>
      )}
      <div className='grid items-start gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]'>
        <aside className='overflow-hidden rounded-2xl border bg-card shadow-sm lg:sticky lg:top-4'>
          <div className='border-b bg-muted/20 p-4'>
            <div className='flex items-center justify-between gap-3'>
              <div>
                <p className='text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase'>
                  Səlahiyyət hədəfi
                </p>
                <p className='mt-1 text-sm text-muted-foreground'>Rol və ya əməkdaş seçin</p>
              </div>
              <span className='flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                <Icons.teams className='size-4.5' />
              </span>
            </div>
            <div className='mt-4 grid grid-cols-2 rounded-xl border bg-background p-1'>
              {(['role', 'user'] as const).map((value) => (
                <Button
                  key={value}
                  size='sm'
                  variant={kind === value ? 'secondary' : 'ghost'}
                  className='w-full'
                  onClick={() => {
                    setTargetSearch('');
                    setKind(value);
                  }}
                >
                  {value === 'role' ? 'Rollar' : 'İstifadəçilər'}
                </Button>
              ))}
            </div>
            <div className='relative mt-3'>
              <Icons.search className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
              <Input
                value={targetSearch}
                onChange={(event) => setTargetSearch(event.target.value)}
                placeholder={kind === 'role' ? 'Rol axtar...' : 'İstifadəçi axtar...'}
                className='h-9 bg-background pl-9'
              />
            </div>
          </div>
          <div className='max-h-[min(60vh,34rem)] space-y-1 overflow-y-auto p-2'>
            {loading && !overview ? (
              Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className='h-16 rounded-xl' />
              ))
            ) : targets.length === 0 ? (
              <p className='px-3 py-8 text-center text-sm text-muted-foreground'>
                Uyğun {kind === 'role' ? 'rol' : 'istifadəçi'} tapılmadı.
              </p>
            ) : (
              targets.map((target) => {
                const selected = target.id === targetId;
                return (
                  <button
                    key={target.id}
                    type='button'
                    onClick={() => {
                      setSelectedId(null);
                      setDetail(null);
                      void loadOverview(target.id);
                    }}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50',
                      selected && 'border-primary/20 bg-primary/10 text-primary'
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold',
                        selected && 'bg-primary text-primary-foreground'
                      )}
                    >
                      {target.name.slice(0, 2).toLocaleUpperCase()}
                    </span>
                    <span className='min-w-0 flex-1'>
                      <span className='block truncate text-sm font-medium'>{target.name}</span>
                      <span className='mt-0.5 block truncate text-xs text-muted-foreground'>
                        {kind === 'role'
                          ? target.name === 'Admin'
                            ? 'Filialın kök icazələrindən alır'
                            : 'Admin rolunun icazələrindən alır'
                          : target.roles.join(', ') || 'Rolsuz hesab'}
                      </span>
                    </span>
                    {selected ? <Icons.circleCheck className='size-4 shrink-0' /> : null}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className='min-w-0 space-y-4'>
          {selectedTarget ? (
            <div className='flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between'>
              <div className='min-w-0'>
                <div className='flex flex-wrap items-center gap-2'>
                  <h2 className='truncate text-lg font-semibold'>{selectedTarget.name}</h2>
                  <Badge variant='outline'>{kind === 'role' ? 'Rol' : 'İstifadəçi'}</Badge>
                  <Badge variant='secondary'>
                    {overview?.targetScope === 'branch' ? 'Filial limitindən' : 'Admin limitindən'}
                  </Badge>
                </div>
                <p className='mt-1 text-sm text-muted-foreground'>
                  {overview?.targetScope === 'branch'
                    ? 'Admin rolu üçün yalnız filialın kök modul və icazələri göstərilir.'
                    : 'Yalnız Admin roluna verilmiş modul və icazələr aşağıda göstərilir.'}
                </p>
              </div>
              <div className='flex items-center gap-2'>
                <Badge variant='secondary'>
                  {overview?.modules.length ?? 0} verilə bilən modul
                </Badge>
                <Badge>
                  {overview?.modules.filter((module) => module.hasAccess).length ?? 0} icazəli
                </Badge>
              </div>
            </div>
          ) : null}

          {overview?.targets.length === 0 ? (
            <EmptyState
              title='Əməkdaş tapılmadı'
              description='Bu filial üçün idarə edilə bilən rol və ya istifadəçi yoxdur.'
            />
          ) : overview && overview.modules.length === 0 ? (
            <EmptyState
              title='Verilə bilən modul yoxdur'
              description={
                overview.targetScope === 'branch'
                  ? 'Super Admin əvvəlcə Filial icazələri bölməsində kök modul və əməliyyatları açmalıdır.'
                  : 'Super Admin əvvəlcə Admin roluna həmin modul və əməliyyatları verməlidir.'
              }
            />
          ) : (
            <ModuleCardGrid
              search={search}
              onSearch={setSearch}
              modules={modules}
              totalCount={overview?.modules.length ?? 0}
              onSelect={(moduleId) => {
                setFocusDependency(null);
                setSelectedId(moduleId);
              }}
              loading={loading && !overview}
              error={error}
              retry={() => {
                void loadOverview(targetId ?? undefined);
              }}
              scopeLabel={kind === 'role' ? 'Rol icazələri' : 'İstifadəçi icazələri'}
            />
          )}
        </section>
      </div>
      <Dialog
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            setDetail(null);
          }
        }}
      >
        <DialogContent className='max-h-[min(92vh,900px)] max-w-5xl grid-rows-[minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-5xl'>
          {loading && !detail ? (
            <PermissionModalSkeleton />
          ) : detail ? (
            <PermissionEditor
              title={detail.module.name}
              description={
                detail.targetScope === 'branch'
                  ? 'Admin rolu · filialın kök icazələrindən seçim'
                  : `Seçilmiş ${kind === 'role' ? 'rol' : 'istifadəçi'} · Admin rolunun icazələrindən seçim`
              }
              items={detail.items}
              decisions={decisions}
              onDecision={setDecision(setDecisions)}
              focusDependency={focusDependency}
              onNavigateDependency={navigateEmployeeDependency}
              disabled={saving || !detail.installed || detail.mode !== 'enforced'}
              footer={
                <Button
                  onClick={save}
                  disabled={
                    saving ||
                    !detail.installed ||
                    detail.mode !== 'enforced' ||
                    Object.keys(pendingChanges).length === 0
                  }
                  className='ml-auto'
                >
                  {saving && <Icons.spinner className='animate-spin' />}
                  Dəyişiklikləri yadda saxla
                </Button>
              }
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ModuleCardGrid({
  search,
  onSearch,
  modules,
  totalCount,
  onSelect,
  loading,
  error,
  retry,
  scopeLabel
}: {
  search: string;
  onSearch: (value: string) => void;
  modules: BranchPermissionModule[];
  totalCount: number;
  onSelect: (id: number) => void;
  loading: boolean;
  error: string | null;
  retry: () => void | Promise<void>;
  scopeLabel: string;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  if (error) return <ErrorState message={error} retry={retry} />;
  const activeCount = modules.filter((module) => module.active).length;
  const accessCount = modules.filter((module) => module.hasAccess).length;
  const visibleModules = modules.filter((module) => {
    if (statusFilter === 'active') return module.active;
    if (statusFilter === 'inactive') return !module.active;
    return true;
  });
  const moduleGroups = groupPermissionModules(visibleModules);

  return (
    <div className='space-y-5'>
      <div className='flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-xs xl:flex-row xl:items-center xl:justify-between'>
        <div className='min-w-0'>
          <div className='flex flex-wrap items-center gap-2'>
            <h2 className='font-semibold'>Modullar</h2>
            <Badge variant='secondary'>{totalCount} modul</Badge>
            {activeCount > 0 && <Badge variant='outline'>{activeCount} aktiv</Badge>}
            {accessCount > 0 && <Badge>{accessCount} icazəli</Badge>}
          </div>
          <p className='mt-1 text-sm text-muted-foreground'>
            {scopeLabel} · modulu seçərək icazələri modalda idarə edin
          </p>
        </div>
        <div className='flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap xl:w-auto xl:justify-end'>
          <div className='relative min-w-56 flex-1 xl:w-72 xl:flex-none'>
            <Icons.search className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              placeholder='Modul adı və ya açarı axtar...'
              className='h-9 pl-9'
            />
          </div>
          <div className='flex min-w-0 items-center gap-2'>
            <div className='flex min-w-0 flex-1 items-center rounded-lg border bg-muted/20 p-0.5 sm:flex-none'>
              {(
                [
                  ['all', 'Hamısı'],
                  ['active', 'Aktiv'],
                  ['inactive', 'Aktiv deyil']
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  type='button'
                  size='sm'
                  variant={statusFilter === value ? 'secondary' : 'ghost'}
                  className='h-7 flex-1 px-2 sm:flex-none'
                  onClick={() => setStatusFilter(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <div className='flex items-center rounded-lg border bg-muted/20 p-0.5'>
              <Button
                type='button'
                size='icon-sm'
                variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
                aria-label='Kart görünüşü'
                aria-pressed={viewMode === 'cards'}
                onClick={() => setViewMode('cards')}
              >
                <Icons.galleryVerticalEnd />
              </Button>
              <Button
                type='button'
                size='icon-sm'
                variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                aria-label='Siyahı görünüşü'
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
              >
                <Icons.list />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className={cn(viewMode === 'cards' && 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3')}>
          {Array.from({ length: viewMode === 'cards' ? 9 : 7 }, (_, index) => (
            <Skeleton
              key={index}
              className={cn('w-full rounded-xl', viewMode === 'cards' ? 'h-44' : 'mb-2 h-18')}
            />
          ))}
        </div>
      ) : visibleModules.length === 0 ? (
        <EmptyState
          title='Modul tapılmadı'
          description='Axtarış və filtr şərtlərinə uyğun idarə edilə bilən modul yoxdur.'
        />
      ) : viewMode === 'cards' ? (
        <div className='space-y-7'>
          {moduleGroups.map((group) => (
            <ModuleGroupSection key={group.id} title={group.title} count={group.modules.length}>
              <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
                {group.modules.map((module) => (
                  <ModuleGridCard key={module.id} module={module} onSelect={onSelect} />
                ))}
              </div>
            </ModuleGroupSection>
          ))}
        </div>
      ) : (
        <div className='space-y-7'>
          {moduleGroups.map((group) => (
            <ModuleGroupSection key={group.id} title={group.title} count={group.modules.length}>
              <div className='overflow-hidden rounded-xl border bg-card shadow-xs'>
                {group.modules.map((module) => (
                  <ModuleListRow key={module.id} module={module} onSelect={onSelect} />
                ))}
              </div>
            </ModuleGroupSection>
          ))}
        </div>
      )}
    </div>
  );
}

function ModuleGroupSection({
  title,
  count,
  children
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className='space-y-3'>
      <div className='flex items-center gap-3'>
        <div className='flex min-w-0 items-center gap-2'>
          <span className='flex size-7 shrink-0 items-center justify-center rounded-lg border bg-muted/35 text-muted-foreground'>
            <Icons.galleryVerticalEnd className='size-3.5' />
          </span>
          <h3 className='truncate text-sm font-semibold'>{title}</h3>
          <Badge variant='secondary' className='tabular-nums'>
            {count}
          </Badge>
        </div>
        <div className='h-px flex-1 bg-border' />
      </div>
      {children}
    </section>
  );
}

function ModuleGridCard({
  module,
  onSelect
}: {
  module: BranchPermissionModule;
  onSelect: (id: number) => void;
}) {
  const allowed = module.allowedActions ?? 0;
  const total = module.totalActions ?? 0;
  const hasProgress = module.allowedActions !== undefined && total > 0;
  const progress = total > 0 ? Math.round((allowed / total) * 100) : 0;

  return (
    <button
      type='button'
      aria-label={`${module.name} modulunun icazələrini idarə et`}
      onClick={() => onSelect(module.id)}
      className='group/module rounded-xl text-left outline-none transition-[transform] hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transform-none'
    >
      <Card className='h-full gap-0 py-0 transition-[border-color,box-shadow,background-color] group-hover/module:border-primary/25 group-hover/module:bg-muted/15 group-hover/module:shadow-md'>
        <CardHeader className='border-b py-4'>
          <div className='flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15'>
            <Icons.lock className='size-5' />
          </div>
          <CardAction>
            <ModuleStatusBadge module={module} />
          </CardAction>
        </CardHeader>
        <CardContent className='flex flex-1 flex-col gap-4 py-4'>
          <div>
            <CardTitle className='truncate transition-colors group-hover/module:text-primary'>
              {module.name}
            </CardTitle>
            <CardDescription className='mt-1 truncate'>{module.key}</CardDescription>
          </div>
          <div className='mt-auto space-y-2'>
            {hasProgress ? (
              <>
                <div className='flex items-center justify-between text-xs text-muted-foreground'>
                  <span>İcazəli əməliyyatlar</span>
                  <span className='font-medium tabular-nums text-foreground'>
                    {allowed}/{total}
                  </span>
                </div>
                <div className='h-1.5 overflow-hidden rounded-full bg-muted'>
                  <div
                    className='h-full rounded-full bg-primary transition-[width]'
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </>
            ) : (
              <p className='text-xs text-muted-foreground'>{moduleSummary(module)}</p>
            )}
            <div className='flex items-center justify-between pt-1 text-sm font-medium'>
              <span>İcazələri idarə et</span>
              <Icons.arrowRight className='size-4 transition-transform group-hover/module:translate-x-1' />
            </div>
          </div>
        </CardContent>
      </Card>
    </button>
  );
}

function ModuleListRow({
  module,
  onSelect
}: {
  module: BranchPermissionModule;
  onSelect: (id: number) => void;
}) {
  const allowed = module.allowedActions;
  const total = module.totalActions ?? 0;

  return (
    <button
      type='button'
      onClick={() => onSelect(module.id)}
      className='group/module grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-3 text-left outline-none transition-colors last:border-b-0 hover:bg-muted/35 focus-visible:bg-muted/50 sm:grid-cols-[auto_minmax(0,1fr)_minmax(10rem,0.7fr)_auto_auto]'
    >
      <span className='flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15'>
        <Icons.lock className='size-4' />
      </span>
      <span className='min-w-0'>
        <span className='block truncate font-medium group-hover/module:text-primary'>
          {module.name}
        </span>
        <span className='block truncate text-xs text-muted-foreground'>{module.key}</span>
      </span>
      <span className='hidden min-w-0 text-xs text-muted-foreground sm:block'>
        {allowed !== undefined && total > 0
          ? `${allowed}/${total} icazəli əməliyyat`
          : moduleSummary(module)}
      </span>
      <ModuleStatusBadge module={module} />
      <Icons.arrowRight className='hidden size-4 text-muted-foreground transition-transform group-hover/module:translate-x-1 sm:block' />
    </button>
  );
}

function ModuleStatusBadge({ module }: { module: BranchPermissionModule }) {
  return (
    <Badge variant={module.active ? 'default' : 'secondary'}>
      {module.active ? 'Aktiv' : 'Aktiv deyil'}
    </Badge>
  );
}

function moduleSummary(module: BranchPermissionModule): string {
  const total = module.totalActions ?? 0;
  if (total > 0) {
    return `${total} idarə edilən əməliyyat${
      module.expiresAt ? ` · ${module.expiresAt.slice(0, 10)} tarixinədək` : ''
    }`;
  }
  return module.expiresAt
    ? `Bitmə tarixi: ${module.expiresAt.slice(0, 10)}`
    : 'İcazələri idarə etməyə hazırdır';
}

function PermissionEditor({
  title,
  description,
  items,
  decisions,
  onDecision,
  focusDependency,
  onNavigateDependency,
  disabled,
  rootMode = false,
  settings,
  footer
}: {
  title: string;
  description: string;
  items: { actions: PermissionItem[]; options: PermissionItem[] };
  decisions: PermissionChanges;
  onDecision: (type: 'actions' | 'options', id: number, value: PermissionDecision) => void;
  focusDependency: PermissionDependency | null;
  onNavigateDependency: (dependency: PermissionDependency) => void;
  disabled: boolean;
  rootMode?: boolean;
  settings?: React.ReactNode;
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
  const [permissionSearch, setPermissionSearch] = useState('');
  const normalizedSearch = permissionSearch.trim().toLocaleLowerCase();
  const itemIndex = useMemo(() => {
    const index = new Map<string, PermissionItem>();
    for (const item of items.actions) index.set(`actions:${item.id}`, item);
    for (const item of items.options) index.set(`options:${item.id}`, item);
    return index;
  }, [items.actions, items.options]);
  useEffect(() => {
    if (!focusDependency) return;
    if (!itemIndex.has(`${focusDependency.type}:${focusDependency.id}`)) return;
    setPermissionSearch(focusDependency.label);
  }, [focusDependency, itemIndex]);
  const visibleActions = useMemo(() => {
    if (!normalizedSearch) return items.actions;
    return items.actions.filter((action) => {
      if (action.label.toLocaleLowerCase().includes(normalizedSearch)) return true;
      return (optionsByAction.get(action.id) ?? []).some((option) =>
        option.label.toLocaleLowerCase().includes(normalizedSearch)
      );
    });
  }, [items.actions, normalizedSearch, optionsByAction]);

  const safeItems = [...items.actions, ...items.options].filter(
    (item) => item.selectable && !isRiskyPermission(item)
  );
  const resetItems = [...items.actions, ...items.options].filter((item) => item.selectable);
  const allowedCount = [...items.actions, ...items.options].filter((item) => {
    const type = item.actionId === undefined ? 'actions' : 'options';
    return decisions[type][String(item.id)] === 'allow';
  }).length;

  const changeDecision = (
    type: 'actions' | 'options',
    item: PermissionItem,
    value: PermissionDecision
  ) => {
    if (value === 'allow') {
      const missing = item.dependencies.find(
        (dependency) => !dependencySatisfied(dependency, decisions)
      );
      if (missing) {
        setPermissionSearch(missing.label);
        onNavigateDependency(missing);
        toast.warning(
          `“${item.label}” icazəsini açmaq üçün əvvəl “${dependencyLabel(missing)}” icazəsini açın.`
        );
        return;
      }
    }
    onDecision(type, item.id, value);
  };

  const applyBulk = (value: PermissionDecision, safeOnly = false) => {
    const candidates = safeOnly ? safeItems : resetItems;
    if (value === 'allow') {
      const candidateKeys = new Set(
        candidates.map(
          (item) => `${item.actionId === undefined ? 'actions' : 'options'}:${item.id}`
        )
      );
      const missing = candidates
        .flatMap((item) => item.dependencies)
        .find(
          (dependency) =>
            !dependencySatisfied(dependency, decisions) &&
            !candidateKeys.has(`${dependency.type}:${dependency.id}`) &&
            (!dependency.alternative ||
              !candidateKeys.has(`${dependency.alternative.type}:${dependency.alternative.id}`))
        );
      if (missing) {
        setPermissionSearch(missing.label);
        onNavigateDependency(missing);
        toast.warning(`Kütləvi seçim üçün əvvəl “${dependencyLabel(missing)}” icazəsini açın.`);
        return;
      }
    }
    for (const item of candidates) {
      const type = item.actionId === undefined ? 'actions' : 'options';
      onDecision(type, item.id, value);
    }
  };

  const applyPossible = () => {
    const result = resolvePossiblePermissions(safeItems, decisions);

    for (const item of safeItems) {
      const type = item.actionId === undefined ? 'actions' : 'options';
      const value = result.changes[type][String(item.id)];
      if (value !== decisions[type][String(item.id)]) onDecision(type, item.id, value);
    }

    if (result.applied === 0) {
      toast.info(
        result.blocked.length > 0
          ? `${result.blocked.length} icazənin asılı olduğu modul və ya icazə bağlıdır.`
          : 'Mümkün olan bütün təhlükəsiz icazələr artıq açıqdır.'
      );
      return;
    }

    if (result.blocked.length > 0) {
      toast.success(
        `${result.applied} mümkün icazə açıldı, ${result.blocked.length} asılı icazə bağlı saxlanıldı.`
      );
      return;
    }

    toast.success(`${result.applied} mümkün icazə açıldı.`);
  };

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <DialogHeader className='border-b px-5 py-4 pr-14'>
        <div className='flex items-start gap-3'>
          <div className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15'>
            <Icons.lock className='size-5' />
          </div>
          <div className='min-w-0'>
            <DialogTitle className='truncate text-lg'>{title}</DialogTitle>
            <DialogDescription className='mt-1'>{description}</DialogDescription>
          </div>
        </div>
      </DialogHeader>
      <div className='min-h-0 flex-1 overflow-y-auto bg-muted/20 p-4 md:p-5'>
        <div className='mx-auto max-w-4xl space-y-4'>
          {settings}
          <div className='space-y-3 rounded-xl border bg-card p-4'>
            <div className='min-w-0'>
              <p className='font-medium'>Əməliyyat və sahə icazələri</p>
              <p className='mt-1 text-xs text-muted-foreground'>
                {rootMode
                  ? `${allowedCount} kök icazə filial üçün açıqdır.`
                  : `${allowedCount} fərdi icazə açıq seçilib. İrsi seçimlər yuxarı səviyyədən gəlir.`}
              </p>
            </div>
            <div className='flex min-w-0 flex-col gap-2 xl:flex-row xl:items-center'>
              <div className='relative min-w-0 flex-1 xl:min-w-64'>
                <Icons.search className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  value={permissionSearch}
                  onChange={(event) => setPermissionSearch(event.target.value)}
                  placeholder='İcazələrdə axtar...'
                  className='h-8 pl-9'
                />
              </div>
              <div className='flex min-w-0 flex-wrap items-center gap-2'>
                <Button
                  variant='outline'
                  size='sm'
                  disabled={disabled}
                  onClick={() => applyBulk('allow', true)}
                >
                  Silmə xaric hamısına icazə ver
                </Button>
                <Button variant='outline' size='sm' disabled={disabled} onClick={applyPossible}>
                  Mümkün olanların hamısını aktivləşdir
                </Button>
                <Button
                  variant='ghost'
                  size='sm'
                  disabled={disabled}
                  onClick={() => applyBulk(rootMode ? 'deny' : 'inherit')}
                >
                  {rootMode ? 'Hamısını bağla' : 'Hamısını yuxarı qaydaya qaytar'}
                </Button>
              </div>
            </div>
          </div>
          <div className='space-y-3'>
            {visibleActions.length === 0 ? (
              <EmptyState
                title={items.actions.length === 0 ? 'İcazə yoxdur' : 'İcazə tapılmadı'}
                description={
                  items.actions.length === 0
                    ? 'Bu modulda idarə edilə bilən əməliyyat tapılmadı.'
                    : 'Axtarış şərtinə uyğun əməliyyat və ya sahə yoxdur.'
                }
              />
            ) : (
              visibleActions.map((action) => {
                const allOptions = optionsByAction.get(action.id) ?? [];
                const actionMatches = action.label.toLocaleLowerCase().includes(normalizedSearch);
                const options =
                  normalizedSearch && !actionMatches
                    ? allOptions.filter((option) =>
                        option.label.toLocaleLowerCase().includes(normalizedSearch)
                      )
                    : allOptions;
                const risky = isRiskyPermission(action) || options.some(isRiskyPermission);
                return (
                  <div
                    key={action.id}
                    className={cn(
                      'overflow-hidden rounded-xl border bg-card',
                      risky && 'border-destructive/40 bg-destructive/[0.025]'
                    )}
                  >
                    <PermissionRow
                      item={action}
                      value={decisions.actions[String(action.id)] ?? 'inherit'}
                      onChange={(value) => changeDecision('actions', action, value)}
                      disabled={disabled}
                      decisions={decisions}
                      rootMode={rootMode}
                      focused={
                        focusDependency?.type === 'actions' && focusDependency.id === action.id
                      }
                      onNavigateDependency={onNavigateDependency}
                    />
                    {options.length > 0 && (
                      <details
                        className='group/fields border-t bg-muted/15'
                        open={normalizedSearch ? true : undefined}
                      >
                        <summary className='flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-xs font-medium text-muted-foreground hover:text-foreground'>
                          <Icons.chevronRight className='size-3.5 transition-transform group-open/fields:rotate-90' />
                          Sahələr və sütunlar ({options.length})
                        </summary>
                        <div className='divide-y border-t px-3'>
                          {options.map((option) => (
                            <PermissionRow
                              key={option.id}
                              item={option}
                              value={decisions.options[String(option.id)] ?? 'inherit'}
                              onChange={(value) => changeDecision('options', option, value)}
                              disabled={disabled}
                              decisions={decisions}
                              rootMode={rootMode}
                              focused={
                                focusDependency?.type === 'options' &&
                                focusDependency.id === option.id
                              }
                              onNavigateDependency={onNavigateDependency}
                            />
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
      <DialogFooter className='m-0 shrink-0 rounded-none px-5 py-4'>{footer}</DialogFooter>
    </div>
  );
}

function PermissionRow({
  item,
  value,
  onChange,
  disabled,
  decisions,
  rootMode,
  focused,
  onNavigateDependency
}: {
  item: PermissionItem;
  value: PermissionDecision;
  onChange: (value: PermissionDecision) => void;
  disabled: boolean;
  decisions: PermissionChanges;
  rootMode: boolean;
  focused: boolean;
  onNavigateDependency: (dependency: PermissionDependency) => void;
}) {
  const blocked = disabled || !item.selectable;
  const risky = isRiskyPermission(item);
  const dependenciesOpen = item.dependencies.every((dependency) =>
    dependencySatisfied(dependency, decisions)
  );
  const effectiveAllowed =
    value === 'allow'
      ? dependenciesOpen
      : value === 'deny'
        ? false
        : item.allowed && dependenciesOpen;
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors',
        focused && 'bg-amber-500/10 ring-1 ring-inset ring-amber-500/35'
      )}
    >
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className={cn('font-medium', risky && 'text-destructive')}>
            {item.label || `#${item.id}`}
          </span>
          {risky && <Badge variant='destructive'>Riskli əməliyyat</Badge>}
          <Badge variant={effectiveAllowed ? 'default' : 'secondary'}>
            {rootMode
              ? effectiveAllowed
                ? 'Filialda açıq'
                : 'Filialda bağlı'
              : effectiveAllowed
                ? 'Effektiv açıq'
                : 'Effektiv bağlı'}
          </Badge>
        </div>
        {(item.reason || item.preview) && (
          <p className='mt-1 text-xs text-muted-foreground'>{item.reason || item.preview}</p>
        )}
        {item.dependencies.length > 0 && (
          <div className='mt-2 space-y-1.5'>
            {item.dependencies.map((dependency) => {
              const satisfied = dependencySatisfied(dependency, decisions);
              return (
                <button
                  key={`${dependency.type}:${dependency.id}`}
                  type='button'
                  onClick={() => onNavigateDependency(dependency)}
                  className={cn(
                    'flex w-fit max-w-full items-start gap-1.5 rounded-md border px-2 py-1 text-left text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50',
                    satisfied
                      ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-800 hover:bg-amber-500/15 dark:text-amber-200'
                  )}
                >
                  {satisfied ? (
                    <Icons.circleCheck className='mt-0.5 size-3.5 shrink-0' />
                  ) : (
                    <Icons.warning className='mt-0.5 size-3.5 shrink-0' />
                  )}
                  <span className='min-w-0'>
                    <span className='font-medium'>{dependencyKindLabel(dependency)}</span>{' '}
                    <span>
                      {dependency.moduleName} → {dependencyLabel(dependency)}
                    </span>{' '}
                    <span className='opacity-75'>
                      {satisfied ? '· açıqdır' : '· açmaq üçün keç'}
                    </span>
                  </span>
                  <Icons.externalLink className='mt-0.5 size-3.5 shrink-0' />
                </button>
              );
            })}
          </div>
        )}
      </div>
      <DecisionControl
        value={value}
        onChange={onChange}
        disabled={blocked}
        label={item.label}
        rootMode={rootMode}
      />
    </div>
  );
}

function dependencySatisfied(
  dependency: PermissionDependency,
  decisions: PermissionChanges
): boolean {
  const includesGrant = (option: Pick<PermissionDependency, 'type' | 'id' | 'satisfied'>) => {
    const current = decisions[option.type][String(option.id)];
    return current === 'allow' || (current !== 'deny' && option.satisfied);
  };
  return (
    includesGrant(dependency) ||
    (dependency.alternative !== undefined && includesGrant(dependency.alternative))
  );
}

function dependencyLabel(dependency: PermissionDependency): string {
  return dependency.alternative
    ? `${dependency.label} / ${dependency.alternative.label}`
    : dependency.label;
}

function resolvePossiblePermissions(
  candidates: PermissionItem[],
  decisions: PermissionChanges
): { changes: PermissionChanges; applied: number; blocked: PermissionItem[] } {
  const pending = candidates.filter((item) => {
    const type = item.actionId === undefined ? 'actions' : 'options';
    return decisions[type][String(item.id)] !== 'allow';
  });
  return unlockPossiblePermissions(pending, decisions, 0);
}

function unlockPossiblePermissions(
  pending: PermissionItem[],
  decisions: PermissionChanges,
  applied: number
): { changes: PermissionChanges; applied: number; blocked: PermissionItem[] } {
  const unlockable = pending.filter((item) =>
    item.dependencies.every((dependency) => dependencySatisfied(dependency, decisions))
  );
  if (unlockable.length === 0) return { changes: decisions, applied, blocked: pending };

  const actionChanges = Object.fromEntries(
    unlockable
      .filter((item) => item.actionId === undefined)
      .map((item) => [String(item.id), 'allow' as const])
  );
  const optionChanges = Object.fromEntries(
    unlockable
      .filter((item) => item.actionId !== undefined)
      .map((item) => [String(item.id), 'allow' as const])
  );
  const next: PermissionChanges = {
    actions: { ...decisions.actions, ...actionChanges },
    options: { ...decisions.options, ...optionChanges }
  };
  const remaining = pending.filter((item) => !unlockable.includes(item));

  return unlockPossiblePermissions(remaining, next, applied + unlockable.length);
}

function dependencyKindLabel(dependency: PermissionDependency): string {
  if (dependency.kind === 'parent') return 'Əsas əməliyyat:';
  if (dependency.kind === 'destination') return 'Keçid icazəsi:';
  return 'Asılı icazə:';
}

function DecisionControl({
  value,
  onChange,
  disabled,
  label,
  rootMode
}: {
  value: PermissionDecision;
  onChange: (value: PermissionDecision) => void;
  disabled: boolean;
  label: string;
  rootMode: boolean;
}) {
  const choices: Array<{ value: PermissionDecision; label: string }> = rootMode
    ? [
        { value: 'allow', label: 'Açıq' },
        { value: 'deny', label: 'Bağlı' }
      ]
    : [
        { value: 'inherit', label: 'Yuxarı qayda' },
        { value: 'allow', label: 'İcazə ver' },
        { value: 'deny', label: 'Qadağan et' }
      ];
  return (
    <div
      className='inline-flex rounded-lg border bg-background p-0.5'
      aria-label={`${label} qərarı`}
    >
      {choices.map((choice) => (
        <button
          key={choice.value}
          type='button'
          disabled={disabled}
          onClick={() => onChange(choice.value)}
          className={cn(
            'rounded-md px-2 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value === choice.value &&
              choice.value === 'allow' &&
              'bg-primary text-primary-foreground',
            value === choice.value && choice.value === 'deny' && 'bg-destructive text-white',
            value === choice.value && choice.value === 'inherit' && 'bg-muted text-foreground',
            value !== choice.value && 'text-muted-foreground hover:text-foreground'
          )}
        >
          {choice.label}
        </button>
      ))}
    </div>
  );
}

function isRiskyPermission(item: PermissionItem): boolean {
  return /(sil|delete|destroy|remove|ləğv)/i.test(item.label);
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

function changedEmployeeDecisions(
  items: PermissionItems,
  decisions: PermissionChanges
): Partial<PermissionChanges> {
  const changes: Partial<PermissionChanges> = {};
  for (const type of ['actions', 'options'] as const) {
    for (const item of items[type]) {
      const value = decisions[type][String(item.id)];
      if (!item.selectable || value === undefined || value === item.decision) continue;
      (changes[type] ??= {})[String(item.id)] = value;
    }
  }
  return changes;
}

function setDecision(
  setChanges: React.Dispatch<React.SetStateAction<PermissionChanges>>
): (type: 'actions' | 'options', id: number, value: PermissionDecision) => void {
  return (type, id, value) =>
    setChanges((current) => ({ ...current, [type]: { ...current[type], [String(id)]: value } }));
}

function PermissionModalSkeleton() {
  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <DialogHeader className='border-b px-5 py-5 pr-14'>
        <DialogTitle className='sr-only'>İcazələr yüklənir</DialogTitle>
        <DialogDescription className='sr-only'>Modul icazələri hazırlanır.</DialogDescription>
        <div className='flex items-center gap-3'>
          <Skeleton className='size-10 rounded-xl' />
          <div className='space-y-2'>
            <Skeleton className='h-5 w-44' />
            <Skeleton className='h-3 w-64 max-w-full' />
          </div>
        </div>
      </DialogHeader>
      <div className='min-h-0 flex-1 space-y-4 overflow-hidden bg-muted/20 p-5'>
        <Skeleton className='h-24 w-full rounded-xl' />
        <Skeleton className='h-20 w-full rounded-xl' />
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className='h-16 w-full rounded-xl' />
        ))}
      </div>
      <div className='flex justify-end border-t bg-muted/50 p-4'>
        <Skeleton className='h-9 w-48' />
      </div>
    </div>
  );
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
