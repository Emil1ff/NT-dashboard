'use client';

import { useEffect, useState } from 'react';

import { formatCurrency, formatPercentage } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { Avatar, AvatarFallback, AvatarImage } from '@shared/components/ui/Avatar';
import { Button } from '@shared/components/ui/Button';
import { Card, CardContent } from '@shared/components/ui/Card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import type { User } from '@services/api/user/userTypes';
import { getUserBranchAssignmentContext, getUserBranchIds } from '@services/api/user/userApi';
import { getRoleLabel } from './UserOptions';

interface UserDetailDialogProps {
  user: User;
  onClose: () => void;
}

export function UserDetailDialog({ user, onClose }: UserDetailDialogProps) {
  const { locale, t } = useI18n();
  const [allowedBranches, setAllowedBranches] = useState<string[] | null>(null);

  useEffect(() => {
    let active = true;
    void getUserBranchAssignmentContext()
      .then(async (context) => {
        if (!context.canManage) return;
        const branchIds = await getUserBranchIds(user.id);
        if (!active) return;
        const selected = new Set(branchIds);
        setAllowedBranches(
          context.branches
            .filter((branch) => selected.has(branch.id))
            .map((branch) => (branch.code ? `${branch.name} · ${branch.code}` : branch.name))
        );
      })
      .catch(() => {
        if (active) setAllowedBranches(null);
      });
    return () => {
      active = false;
    };
  }, [user.id]);
  const bonusValue =
    user.bonusMethod === 'tiered'
      ? user.bonusTiers
          ?.map(
            (tier) =>
              `${formatCurrency(locale, tier.from)}: ${formatPercentage(locale, tier.percent)}`
          )
          .join(', ')
      : formatPercentage(locale, user.bonusPercent ?? 0);
  const details = [
    { label: t('customer.field.email'), value: user.email },
    { label: t('customer.field.phone'), value: user.phone },
    { label: t('user.role'), value: getRoleLabel(user.role) },
    {
      label: t('customer.field.status'),
      value: t(user.status === 'active' ? 'customer.status.active' : 'customer.status.inactive')
    },
    { label: t('user.field.store'), value: user.store },
    ...(allowedBranches === null
      ? []
      : [
          {
            label: t('user.field.allowedBranches'),
            value: allowedBranches.join(', ') || t('user.branches.noneAssigned')
          }
        ]),
    {
      label: t('user.field.bonusMethod'),
      value: t(user.bonusMethod === 'tiered' ? 'user.bonus.tiered' : 'user.bonus.fixed')
    },
    { label: t('user.field.bonusPercent'), value: bonusValue }
  ];

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-4xl'>
        <DialogHeader className='border-b px-6 py-5 pr-12'>
          <DialogTitle>
            {user.first_name} {user.last_name}
          </DialogTitle>
          <DialogDescription>{t('user.detail.description')}</DialogDescription>
        </DialogHeader>
        <ScrollArea className='min-h-0'>
          <div className='grid gap-6 p-6 md:grid-cols-[220px_1fr]'>
            <Card>
              <CardContent className='flex flex-col items-center gap-4 p-6'>
                <Avatar className='size-24'>
                  <AvatarImage src={user.avatarUrl} alt={user.first_name} />
                  <AvatarFallback>{user.first_name.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <p className='text-lg font-semibold'>
                  {user.first_name} {user.last_name}
                </p>
              </CardContent>
            </Card>
            <dl className='divide-y'>
              {details.map(({ label, value }) => (
                <div
                  key={label}
                  className='grid grid-cols-[120px_minmax(0,1fr)] gap-3 py-3 text-sm'
                >
                  <dt className='text-muted-foreground'>{label}</dt>
                  <dd className='break-words font-medium'>{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </div>
        </ScrollArea>
        <DialogFooter className='m-0 border-t px-6 py-4'>
          <Button variant='outline' onClick={onClose}>
            {t('customer.detail.close')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
