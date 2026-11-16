'use client';

import { useState } from 'react';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import PageContainer from '@core/layout/PageContainer';
import { useI18n } from '@core/i18n/I18nProvider';
import { Button } from '@shared/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@shared/components/ui/Card';
import { Input } from '@shared/components/ui/Input';
import { Switch } from '@shared/components/ui/Switch';
import { Textarea } from '@shared/components/ui/Textarea';
import { useAppForm } from '@shared/lib/form';
import { cn } from '@shared/lib/utils';
import {
  createSettingsSourceSchema,
  type SettingsSourceFormValues
} from '../schemas/settingsSourceSchema';

type FieldKind =
  | 'text'
  | 'number'
  | 'url'
  | 'password'
  | 'color'
  | 'file'
  | 'textarea'
  | 'select'
  | 'switch';

interface SettingField {
  label: string;
  kind?: FieldKind;
  hint?: string;
  placeholder?: string;
  defaultValue?: string;
  options?: string[];
  full?: boolean;
}

interface SettingGroup {
  title: string;
  description?: string;
  fields: SettingField[];
}

interface SettingSection {
  id: string;
  title: string;
  description: string;
  groups: SettingGroup[];
}

const commonStoreFields: SettingField[] = [
  { label: 'Mağazanın adı' },
  { label: 'Brend şüarı və ya moto' },
  { label: 'Mağazanın ünvanı' },
  { label: 'Mağazanın telefonu' },
  { label: 'Mağazanın saytı', kind: 'url' },
  { label: 'Faktura alt mətni' },
  { label: 'VÖEN' },
  { label: 'Şərtlər və qaydalar', kind: 'textarea' }
];

const sections: SettingSection[] = [
  {
    id: 'general',
    title: 'Ümumi məlumat',
    description: 'Sayt, brend, valyuta və mağaza məlumatları.',
    groups: [
      {
        title: 'Sayt məlumatları',
        fields: [
          { label: 'Sayt başlığı' },
          {
            label: 'Saat qurşağı',
            kind: 'select',
            options: ['Asia/Baku', 'Asia/Dhaka', 'Europe/Istanbul', 'UTC']
          },
          { label: 'Sayt loqosu', kind: 'file', hint: '105 × 30 px' },
          { label: 'Faktura və qəbz loqosu', kind: 'file', hint: '105 × 30 px' },
          { label: 'Favicon', kind: 'file', hint: '16 × 16 px' },
          { label: 'Əsas rəng', kind: 'color', defaultValue: '#2aa9a4' },
          { label: 'İkinci rəng', kind: 'color', defaultValue: '#292b5e' },
          { label: 'Fərdi valyuta simvolu', placeholder: '₼' },
          { label: 'Valyuta məzənnəsi', kind: 'number', defaultValue: '1' },
          { label: 'Valyuta mübadiləsi mənbəyi', defaultValue: 'USD' },
          { label: 'Standart vergi (%)', kind: 'number' },
          { label: 'Şübhəli borc gün limiti', kind: 'number', defaultValue: '90' },
          { label: 'Valyuta çevrilməsi API-dən', kind: 'switch' },
          { label: 'Loqo fakturada və qəbzdə göstərilsin', kind: 'switch' }
        ]
      }
    ]
  },
  {
    id: 'chat',
    title: 'Söhbət tənzimləmələri',
    description: 'Gözləməyə alınmış söhbətlərin vaxt qaydaları.',
    groups: [
      {
        title: 'Söhbət vaxtı',
        fields: [
          {
            label: 'Gözləməyə alınmış söhbətin müddəti (dəqiqə)',
            kind: 'number',
            defaultValue: '15',
            hint: 'Vaxt yalnız “Gözləməyə al” seçildikdə başlayır.',
            full: true
          }
        ]
      }
    ]
  },
  {
    id: 'login',
    title: 'Giriş',
    description: 'Giriş ekranının şəkilləri və mesajı.',
    groups: [
      {
        title: 'Giriş məlumatları',
        fields: [
          { label: 'Giriş arxa fonu', kind: 'file' },
          { label: 'Giriş mesajı', kind: 'textarea' }
        ]
      },
      {
        title: 'Giriş slayderi (PC)',
        fields: [1, 2, 3].map((number) => ({ label: `Slayder şəkli ${number}`, kind: 'file' }))
      },
      {
        title: 'Giriş slayderi (mobil)',
        fields: [1, 2, 3].map((number) => ({
          label: `Mobil slayder şəkli ${number}`,
          kind: 'file'
        }))
      }
    ]
  },
  {
    id: 'payment',
    title: 'Ödəniş üsulu',
    description: 'PayPal və Stripe bağlantısı.',
    groups: [
      {
        title: 'PayPal',
        fields: [
          { label: 'Baza URL', kind: 'url' },
          { label: 'Müştəri ID' },
          { label: 'Müştəri gizli açarı', kind: 'password' }
        ]
      },
      {
        title: 'Stripe',
        fields: [{ label: 'Açıq açar' }, { label: 'Gizli açar', kind: 'password' }]
      }
    ]
  },
  {
    id: 'smtp',
    title: 'SMTP poçt',
    description: 'Sistem e-poçtunun göndərilmə ayarları.',
    groups: [
      {
        title: 'SMTP bağlantısı',
        fields: [
          { label: 'Host' },
          { label: 'Port', kind: 'number' },
          { label: 'Şifrələmə', kind: 'select', options: ['TLS', 'SSL', 'Yoxdur'] },
          { label: 'İstifadəçi adı' },
          { label: 'Şifrə', kind: 'password' },
          { label: 'Göndərən ünvanı' },
          { label: 'Göndərən adı' }
        ]
      }
    ]
  },
  {
    id: 'product',
    title: 'Məhsul tənzimləməsi',
    description: 'SKU və stok xəbərdarlığı qaydaları.',
    groups: [
      {
        title: 'SKU tənzimləməsi',
        fields: [
          { label: 'Avtomatik SKU', kind: 'switch' },
          { label: 'SKU redaktə olunsun', kind: 'switch' },
          { label: 'Prefiks' },
          { label: 'Suffiks' }
        ]
      },
      {
        title: 'Məhsul stoku xəbərdarlığı',
        fields: [{ label: 'E-poçt alacaq rollar' }]
      }
    ]
  },
  {
    id: 'api',
    title: 'API açarı',
    description: 'Ümumi API bağlantı məlumatları.',
    groups: [
      {
        title: 'API bağlantısı',
        fields: [
          { label: 'API URL', kind: 'url' },
          { label: 'API açarı', kind: 'password' }
        ]
      }
    ]
  },
  {
    id: 'production',
    title: 'İstehsal API',
    description: 'POS istehsal API bağlantısı və sinxronizasiya.',
    groups: [
      {
        title: 'Bağlantı',
        fields: [
          { label: 'İnteqrasiya aktivdir', kind: 'switch' },
          { label: 'Production baza URL', kind: 'url' },
          { label: 'Client ID' },
          { label: 'Client secret', kind: 'password' },
          { label: 'POS Production Client secret', kind: 'password' },
          { label: 'POS Production Client ID' },
          { label: 'POS API endpoint prefiksi' },
          { label: 'Production → POS əlaqə prefiksi' }
        ]
      },
      {
        title: 'Sinxronizasiya seçimləri',
        fields: [
          { label: 'POS məhsulları yarat', kind: 'switch' },
          { label: 'POS məhsul variantlarını yarat', kind: 'switch' },
          { label: 'POS məhsul kateqoriyalarını yarat', kind: 'switch' },
          { label: 'POS-da satışları göndər', kind: 'switch' },
          { label: 'Production anbarlarını POS-a aç', kind: 'switch' },
          { label: 'POS-dan stok transferlərini göstər', kind: 'switch' }
        ]
      }
    ]
  },
  {
    id: 'notifications',
    title: 'Bildiriş tənzimləməsi',
    description: 'Sistem və e-poçt bildirişlərini idarə edin.',
    groups: [
      {
        title: 'Bildirişlər',
        fields: [
          { label: 'Faktura yaradıldı — sistem', kind: 'switch' },
          { label: 'Faktura yaradıldı — e-poçt', kind: 'switch' },
          { label: 'Faktura qaytarma — sistem', kind: 'switch' },
          { label: 'Faktura qaytarma — e-poçt', kind: 'switch' },
          { label: 'Stok xəbərdarlığı — sistem', kind: 'switch' },
          { label: 'Stok xəbərdarlığı — e-poçt', kind: 'switch' }
        ]
      }
    ]
  },
  {
    id: 'pusher',
    title: 'Pusher konfiqurasiyası',
    description: 'Real vaxt bildirişləri üçün Pusher məlumatları.',
    groups: [
      {
        title: 'Pusher',
        fields: [
          { label: 'Pusher App ID' },
          { label: 'Pusher App açarı' },
          { label: 'Pusher App gizli açarı', kind: 'password' },
          { label: 'Pusher App klasteri' }
        ]
      }
    ]
  },
  {
    id: 'formatting',
    title: 'Formatlaşdırma tənzimləməsi',
    description: 'Rəqəmlərin göstərilmə qaydası.',
    groups: [
      {
        title: 'Rəqəm formatı',
        fields: [
          { label: 'Onluq ayırıcı', kind: 'select', options: [',', '.'] },
          { label: 'Onluq sayların sayı', kind: 'number', defaultValue: '2' }
        ]
      }
    ]
  },
  {
    id: 'customer-sources',
    title: 'Müştəri mənbələri',
    description: 'Müştərilərin gəldiyi sosial və tərəfdaş kanallar.',
    groups: [
      {
        title: 'Sosial şəbəkələr',
        fields: [{ label: 'Sosial şəbəkənin adı' }]
      },
      {
        title: 'Partnyor mağazalar',
        fields: [{ label: 'Partnyor mağazanın adı' }]
      }
    ]
  }
];

const sectionIds = sections.map((section) => section.id);

function FieldControl({
  field,
  id,
  value,
  onChange
}: {
  field: SettingField;
  id: string;
  value: string | boolean | undefined;
  onChange: (value: string | boolean) => void;
}) {
  if (field.kind === 'switch') {
    return (
      <div className='flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-3'>
        <label htmlFor={id} className='text-sm font-medium'>
          {field.label}
        </label>
        <Switch id={id} checked={value === true} onCheckedChange={onChange} />
      </div>
    );
  }

  return (
    <div className={cn('grid min-w-0 gap-2', field.full && 'md:col-span-2')}>
      <label htmlFor={id} className='text-sm font-medium'>
        {field.label}
      </label>
      {field.kind === 'textarea' ? (
        <Textarea
          id={id}
          value={String(value ?? field.defaultValue ?? '')}
          onChange={(event) => onChange(event.target.value)}
          className='min-h-28'
        />
      ) : field.kind === 'select' ? (
        <select
          id={id}
          value={String(value ?? field.options?.[0] ?? '')}
          onChange={(event) => onChange(event.target.value)}
          className='border-input bg-background h-9 w-full rounded-lg border px-3 text-sm'
        >
          {field.options?.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : field.kind === 'file' ? (
        <Input id={id} type='file' accept='image/*' className='h-auto py-1.5' />
      ) : field.kind === 'color' ? (
        <Input
          id={id}
          type='color'
          value={String(value ?? field.defaultValue ?? '#000000')}
          onChange={(event) => onChange(event.target.value)}
          className='h-9 w-full p-1'
        />
      ) : (
        <Input
          id={id}
          type={field.kind ?? 'text'}
          value={String(value ?? field.defaultValue ?? '')}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          autoComplete={field.kind === 'password' ? 'off' : undefined}
        />
      )}
      {field.hint && <p className='text-muted-foreground text-xs'>{field.hint}</p>}
    </div>
  );
}

function SourceTable({
  title,
  items,
  onAdd
}: {
  title: string;
  items: string[];
  onAdd: (name: string) => void;
}) {
  const defaultValues: SettingsSourceFormValues = { name: '' };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: createSettingsSourceSchema('Mənbənin adını daxil edin.') },
    onSubmit: ({ value }) => {
      onAdd(value.name);
      form.reset();
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Bu mənbədən gələn müştəriləri ayırd etmək üçün siyahı.</CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <form
          className='flex flex-wrap gap-2'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            form.handleSubmit();
          }}
        >
          <form.Field
            name='name'
            children={(field) => (
              <Input
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                aria-label={title}
                placeholder='Mənbənin adı'
                className='min-w-40 flex-1'
              />
            )}
          />
          <Button type='submit'>Əlavə et</Button>
        </form>
        <div className='overflow-hidden rounded-lg border border-border'>
          <div className='bg-muted/50 grid grid-cols-[1fr_auto] gap-4 px-3 py-2 text-xs font-medium'>
            <span>Ad</span>
            <span>Sıra</span>
          </div>
          {items.length === 0 ? (
            <p className='text-muted-foreground px-3 py-5 text-sm'>Hələ mənbə əlavə edilməyib.</p>
          ) : (
            items.map((item, index) => (
              <div
                key={`${item}-${index}`}
                className='grid grid-cols-[1fr_auto] gap-4 border-t border-border px-3 py-2 text-sm'
              >
                <span>{item}</span>
                <span className='text-muted-foreground'>{index + 1}</span>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function OtherSettings() {
  const { translateNavigation } = useI18n();
  const [sectionId, setSectionId] = useQueryState(
    'section',
    parseAsStringLiteral(sectionIds).withDefault('general')
  );
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [sources, setSources] = useState<Record<string, string[]>>({});
  const activeSection = sections.find((section) => section.id === sectionId) ?? sections[0];
  const groups: SettingGroup[] = [
    ...(activeSection.id === 'general'
      ? []
      : [{ title: 'Mağaza məlumatları', fields: commonStoreFields }]),
    ...activeSection.groups,
    ...(activeSection.id === 'general'
      ? [{ title: 'Mağaza məlumatları', fields: commonStoreFields }]
      : [])
  ];

  function updateValue(key: string, value: string | boolean) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  return (
    <PageContainer pageTitle={translateNavigation('Digər')}>
      <div className='grid min-w-0 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]'>
        <nav aria-label='Digər tənzimləmə bölmələri' className='min-w-0'>
          <Card className='lg:sticky lg:top-2'>
            <CardHeader>
              <CardTitle>Bölmələr</CardTitle>
            </CardHeader>
            <CardContent className='flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible'>
              {sections.map((section) => (
                <Button
                  key={section.id}
                  type='button'
                  variant={section.id === sectionId ? 'secondary' : 'ghost'}
                  onClick={() => void setSectionId(section.id)}
                  aria-current={section.id === sectionId ? 'page' : undefined}
                  className='min-w-max justify-start lg:w-full lg:min-w-0'
                >
                  <span className='truncate'>{section.title}</span>
                </Button>
              ))}
            </CardContent>
          </Card>
        </nav>

        <div className='grid min-w-0 content-start gap-5'>
          <div>
            <h2 className='text-xl font-semibold'>{activeSection.title}</h2>
            <p className='text-muted-foreground mt-1 text-sm'>{activeSection.description}</p>
          </div>
          {groups.map((group, groupIndex) =>
            activeSection.id === 'customer-sources' && group.title !== 'Mağaza məlumatları' ? (
              <SourceTable
                key={group.title}
                title={group.title}
                items={sources[group.title] ?? []}
                onAdd={(name) =>
                  setSources((current) => ({
                    ...current,
                    [group.title]: [...(current[group.title] ?? []), name]
                  }))
                }
              />
            ) : (
              <Card key={group.title}>
                <CardHeader>
                  <CardTitle>{group.title}</CardTitle>
                  {group.description && <CardDescription>{group.description}</CardDescription>}
                </CardHeader>
                <CardContent className='grid gap-4 md:grid-cols-2'>
                  {group.fields.map((field, fieldIndex) => {
                    const key =
                      group.title === 'Mağaza məlumatları'
                        ? `store-${fieldIndex}`
                        : `${activeSection.id}-${groupIndex}-${fieldIndex}`;
                    return (
                      <FieldControl
                        key={key}
                        id={`setting-${key}`}
                        field={field}
                        value={values[key]}
                        onChange={(value) => updateValue(key, value)}
                      />
                    );
                  })}
                </CardContent>
              </Card>
            )
          )}
        </div>
      </div>
    </PageContainer>
  );
}
