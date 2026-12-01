import { useEffect, useState, type ReactNode } from 'react';
import { getAvailableBranches, type PosBranch } from '@services/api/auth/authApi';
import { getPosBranch, setPosBranch } from '@services/api/pos/posClient';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/components/ui/Card';

export function PosBranchGate({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [branches, setBranches] = useState<PosBranch[] | null>(null);
  const [selected, setSelected] = useState<string | null>(getPosBranch());
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    getAvailableBranches(retry)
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

  if (branches && selected && branches.some((item) => String(item.id) === selected))
    return children;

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
                setPosBranch(branch.id);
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
