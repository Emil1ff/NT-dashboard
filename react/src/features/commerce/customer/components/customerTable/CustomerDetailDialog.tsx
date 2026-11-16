'use client';

import type { ReactNode } from 'react';
import { localeTags, type TranslationKey } from '@core/i18n/i18n';
import { useI18n } from '@core/i18n/I18nProvider';
import { useAppDispatch, useAppSelector } from '@core/store/hooks';
import {
  closeCustomerDetail,
  openCustomerEditDialog,
  selectCustomerDetail
} from '@core/store/slices/customerSlice';
import { Avatar, AvatarFallback } from '@shared/components/ui/Avatar';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@shared/components/ui/Dialog';
import { ScrollArea } from '@shared/components/ui/ScrollArea';
import { Separator } from '@shared/components/ui/Separator';
import type { CustomerAddress } from '@services/api/customer/customerTypes';
import { cn } from '@shared/lib/utils';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

const sourceKeys = {
  recommendation: 'customer.source.recommendation',
  social: 'customer.source.social',
  website: 'customer.source.website',
  other: 'customer.source.other'
} as const;

const countryKeys = {
  az: 'customer.country.az',
  tr: 'customer.country.tr',
  ge: 'customer.country.ge',
  ru: 'customer.country.ru'
} as const;

function getInitials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
}

function getCountryLabel(country: string, t: Translate): string {
  const key = countryKeys[country as keyof typeof countryKeys];
  return key ? t(key) : t('customer.source.other');
}

function addressesMatch(first: CustomerAddress, second: CustomerAddress): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}

export function CustomerDetailDialog() {
  const dispatch = useAppDispatch();
  const customer = useAppSelector(selectCustomerDetail);
  const { locale, t } = useI18n();

  function closeDialog(): void {
    dispatch(closeCustomerDetail());
  }

  if (!customer) return null;

  const fullName = `${customer.firstName} ${customer.lastName}`;
  const billingMatchesMain = addressesMatch(customer.address, customer.billingAddress);

  return (
    <Dialog open onOpenChange={(open) => !open && closeDialog()}>
      <DialogContent className='grid h-[calc(100dvh-2rem)] max-h-[52rem] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-clip p-0 sm:max-w-4xl [&>[data-slot=dialog-close]]:size-8'>
        <DialogHeader className='shrink-0 border-b px-6 py-5 pr-12'>
          <div className='flex items-center gap-4'>
            <Avatar size='lg' className='rounded-xl'>
              <AvatarFallback className='rounded-xl font-medium'>
                {getInitials(customer.firstName, customer.lastName)}
              </AvatarFallback>
            </Avatar>
            <div className='flex min-w-0 flex-1 flex-col gap-1'>
              <DialogTitle className='truncate'>{fullName}</DialogTitle>
              <DialogDescription>{t('customer.detail.description')}</DialogDescription>
            </div>
            <div className='flex shrink-0 flex-wrap items-center justify-end gap-2'>
              <Badge variant={customer.status === 'active' ? 'default' : 'secondary'}>
                {customer.status === 'active'
                  ? t('customer.status.active')
                  : t('customer.status.inactive')}
              </Badge>
              <Badge variant={customer.verified ? 'outline' : 'secondary'}>
                {customer.verified
                  ? t('customer.detail.verified')
                  : t('customer.detail.unverified')}
              </Badge>
            </div>
          </div>
        </DialogHeader>
        <ScrollArea className='min-h-0 flex-1 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:w-3 [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:rounded-full [&_[data-orientation=vertical][data-slot=scroll-area-scrollbar]]:bg-muted/80 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/55'>
          <div className='flex flex-col gap-6 px-6 py-5'>
            <DetailSection title={t('customer.section.account')}>
              <DetailItem label={t('customer.field.firstName')} value={customer.firstName} />
              <DetailItem label={t('customer.field.lastName')} value={customer.lastName} />
              <DetailItem label={t('customer.field.email')} value={customer.email} />
              <DetailItem label={t('customer.field.phone')} value={customer.phone} />
            </DetailSection>

            <Separator />

            <DetailSection title={t('customer.section.profile')}>
              <DetailItem label={t('customer.field.company')} value={customer.company || '—'} />
              <DetailItem
                label={t('customer.field.position')}
                value={customer.position || t('customer.table.noPosition')}
              />
              <DetailItem
                label={t('customer.field.source')}
                value={t(
                  sourceKeys[customer.source as keyof typeof sourceKeys] ?? sourceKeys.other
                )}
              />
              <DetailItem
                label={t('customer.field.status')}
                value={
                  customer.status === 'active'
                    ? t('customer.status.active')
                    : t('customer.status.inactive')
                }
              />
              <DetailItem
                label={t('customer.table.verified')}
                value={customer.verified ? t('customer.table.yes') : t('customer.table.no')}
              />
              <DetailItem
                label={t('customer.field.avatar')}
                value={customer.avatarName || t('customer.detail.noAvatar')}
              />
              <DetailItem
                label={t('customer.detail.createdAt')}
                value={new Intl.DateTimeFormat(localeTags[locale], {
                  dateStyle: 'long',
                  timeStyle: 'short'
                }).format(new Date(customer.createdAt))}
              />
            </DetailSection>

            <Separator />

            <DetailSection title={t('customer.section.address')}>
              <AddressItems address={customer.address} t={t} />
            </DetailSection>

            <Separator />

            <DetailSection title={t('customer.section.billingAddress')}>
              <DetailItem
                className='sm:col-span-2'
                label={t('customer.detail.addressRelation')}
                value={
                  billingMatchesMain
                    ? t('customer.detail.sameAddress')
                    : t('customer.detail.differentAddress')
                }
              />
              <AddressItems address={customer.billingAddress} t={t} />
            </DetailSection>
          </div>
        </ScrollArea>

        <DialogFooter className='mx-0 mb-0 shrink-0 px-6 py-4'>
          <Button
            type='button'
            variant='outline'
            size='lg'
            className='min-w-24'
            onClick={closeDialog}
          >
            {t('customer.detail.close')}
          </Button>
          <Button
            type='button'
            size='lg'
            className='min-w-28'
            onClick={() => {
              dispatch(openCustomerEditDialog(customer.id));
            }}
          >
            {t('customer.actions.edit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface DetailSectionProps {
  title: string;
  children: ReactNode;
}

function DetailSection({ title, children }: DetailSectionProps) {
  return (
    <section className='flex flex-col gap-4'>
      <h3 className='text-sm font-semibold'>{title}</h3>
      <dl className='grid gap-x-8 gap-y-4 sm:grid-cols-2'>{children}</dl>
    </section>
  );
}

interface AddressItemsProps {
  address: CustomerAddress;
  t: Translate;
}

function AddressItems({ address, t }: AddressItemsProps) {
  return (
    <>
      <DetailItem label={t('customer.field.addressLine1')} value={address.line1 || '—'} />
      <DetailItem label={t('customer.field.addressLine2')} value={address.line2 || '—'} />
      <DetailItem label={t('customer.field.country')} value={getCountryLabel(address.country, t)} />
      <DetailItem label={t('customer.field.region')} value={address.region || '—'} />
      <DetailItem label={t('customer.field.city')} value={address.city || '—'} />
      <DetailItem label={t('customer.field.postalCode')} value={address.postalCode || '—'} />
      <DetailItem
        className='sm:col-span-2'
        label={t('customer.field.shortAddress')}
        value={address.shortAddress || '—'}
      />
    </>
  );
}

interface DetailItemProps {
  className?: string;
  label: string;
  value: ReactNode;
}

function DetailItem({ className, label, value }: DetailItemProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <dt className='text-muted-foreground text-xs font-medium'>{label}</dt>
      <dd className='text-sm font-medium break-words'>{value}</dd>
    </div>
  );
}
