import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useHref, useLocation } from 'react-router-dom';
import { getAvailableBranches, type PosBranch } from '@services/api/auth/authApi';
import { getSessionBootstrap } from '@services/api/auth/sessionWarmup';
import { getPosBranch, setPosBranch } from '@services/api/pos/posClient';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/components/ui/Card';

interface PosBranchContextValue {
  branches: PosBranch[];
  selectedBranch: PosBranch;
  selectBranch: (branchId: number) => void;
  refreshBranches: () => void;
}

const PosBranchContext = createContext<PosBranchContextValue | null>(null);

export function PosBranchGate({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const branchPage = useHref(
    pathname.replace(/(\/product|\/warehouse\/transfers)\/[1-9]\d*\/?$/, '$1')
  );
  const [branches, setBranches] = useState<PosBranch[] | null>(null);
  const [selected, setSelected] = useState<string | null>(getPosBranch());
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const request =
      retry > 0
        ? getAvailableBranches(retry)
        : getSessionBootstrap().then(
            ({ branches: items }) => items,
            () => getAvailableBranches()
          );
    request
      .then((items) => {
        if (!active) return;
        setBranches(items);
        setError('');
        const current = getPosBranch();
        const branch =
          items.find((item) => String(item.id) === current) ??
          (items.length === 1 ? items[0] : null);
        if (branch) {
          setPosBranch(branch.id);
          if (retry > 0 && current && String(branch.id) !== current) {
            window.location.reload();
            return;
          }
          setSelected(String(branch.id));
        } else {
          setSelected(null);
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      });
    return () => {
      active = false;
    };
  }, [retry]);

  const selectedBranch = branches?.find((item) => String(item.id) === selected);
  const context = useMemo<PosBranchContextValue | null>(
    () =>
      branches && selectedBranch
        ? {
            branches,
            selectedBranch,
            selectBranch: (branchId) => {
              if (
                branchId === selectedBranch.id ||
                !branches.some((branch) => branch.id === branchId)
              )
                return;
              setPosBranch(branchId);
              window.location.replace(branchPage);
            },
            refreshBranches: () => setRetry((value) => value + 1)
          }
        : null,
    [branches, branchPage, selectedBranch]
  );

  if (context) {
    return <PosBranchContext.Provider value={context}>{children}</PosBranchContext.Provider>;
  }

  return (
    <div className='flex min-h-svh items-center justify-center bg-background p-6'>
      <Card className='w-full max-w-md'>
        <CardHeader>
          <CardTitle>{t('branch.choose')}</CardTitle>
        </CardHeader>
        <CardContent className='grid gap-3'>
          {error ? (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          ) : null}
          {branches?.length === 0 ? (
            <p className='text-sm text-muted-foreground'>{t('branch.none')}</p>
          ) : null}
          {branches?.map((branch) => (
            <Button
              key={branch.id}
              variant='outline'
              onClick={() => {
                const previous = getPosBranch();
                setPosBranch(branch.id);
                if (previous && previous !== String(branch.id)) {
                  window.location.replace(branchPage);
                  return;
                }
                setSelected(String(branch.id));
              }}
            >
              {branch.name}
            </Button>
          ))}
          {error ? (
            <Button onClick={() => setRetry((value) => value + 1)}>{t('branch.retry')}</Button>
          ) : null}
          {!error && !branches ? (
            <p className='text-sm text-muted-foreground'>{t('branch.loading')}</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

export function usePosBranch(): PosBranchContextValue {
  const context = useContext(PosBranchContext);
  if (!context) throw new Error('usePosBranch must be used inside PosBranchGate');
  return context;
}
