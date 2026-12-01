'use client';

import { useEffect, useMemo, useState } from 'react';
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
  getSystemSettings,
  updateSystemSettings,
  type SettingsOption,
  type SystemSettingsResponse
} from '@services/api/settings/settingsApi';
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
  settingKey?: string;
  kind?: FieldKind;
  hint?: string;
  placeholder?: string;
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
  { label: 'Mağazanın adı', settingKey: 'general.store_name' },
  { label: 'Brend şüarı və ya moto', settingKey: 'general.brand_slogan' },
  { label: 'Mağazanın ünvanı', settingKey: 'general.store_address' },
  { label: 'Mağazanın telefonu', settingKey: 'general.store_mobile' },
  { label: 'Mağazanın saytı', kind: 'url', settingKey: 'general.store_website' },
  { label: 'Faktura alt mətni', settingKey: 'general.invoice_footer' },
  { label: 'VÖEN', settingKey: 'general.tin' },
  {
    label: 'Şərtlər və qaydalar',
    kind: 'textarea',
    settingKey: 'general.terms_and_conditions'
  }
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
          { label: 'Sayt başlığı', settingKey: 'general.site_title' },
          {
            label: 'Saat qurşağı',
            settingKey: 'general.timezone',
            kind: 'select',
            options: ['Asia/Baku', 'Asia/Dhaka', 'Europe/Istanbul', 'UTC']
          },
          {
            label: 'Sayt loqosu',
            kind: 'file',
            hint: '105 × 30 px',
            settingKey: 'general.site_logo'
          },
          {
            label: 'Faktura və qəbz loqosu',
            kind: 'file',
            hint: '105 × 30 px',
            settingKey: 'general.receipt_logo'
          },
          { label: 'Favicon', kind: 'file', hint: '16 × 16 px', settingKey: 'general.favicon' },
          {
            label: 'Əsas rəng',
            kind: 'color',
            settingKey: 'general.primary_color'
          },
          {
            label: 'İkinci rəng',
            kind: 'color',
            settingKey: 'general.secondary_color'
          },
          {
            label: 'Fərdi valyuta simvolu',
            placeholder: '₼',
            settingKey: 'general.currency_symbol'
          },
          {
            label: 'Valyuta məzənnəsi',
            kind: 'number',
            settingKey: 'general.currency_exchange_rate'
          },
          {
            label: 'Valyuta mübadiləsi mənbəyi',
            settingKey: 'general.currency_exchange_from'
          },
          { label: 'Standart vergi (%)', kind: 'number', settingKey: 'general.default_tax' },
          {
            label: 'Şübhəli borc gün limiti',
            kind: 'number',
            settingKey: 'general.bad_debt_days'
          },
          {
            label: 'Valyuta çevrilməsi API-dən',
            kind: 'switch',
            settingKey: 'general.currency_convert_form_api'
          },
          {
            label: 'Loqo fakturada və qəbzdə göstərilsin',
            kind: 'switch',
            settingKey: 'general.is_logo_show_in_invoice'
          }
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
            settingKey: 'pos_cart.cart_minutes',
            kind: 'number',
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
          { label: 'Giriş arxa fonu', kind: 'file', settingKey: 'general.login_background' },
          { label: 'Giriş mesajı', kind: 'textarea', settingKey: 'general.login_message_system' }
        ]
      },
      {
        title: 'Giriş slayderi (PC)',
        fields: [1, 2, 3].map((number) => ({
          label: `Slayder şəkli ${number}`,
          kind: 'file',
          settingKey: `general.login_slider_image_${number}`
        }))
      },
      {
        title: 'Giriş slayderi (mobil)',
        fields: [1, 2, 3].map((number) => ({
          label: `Mobil slayder şəkli ${number}`,
          kind: 'file',
          settingKey: `general.login_slider_image_m_${number}`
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
          { label: 'Baza URL', kind: 'url', settingKey: 'paypal.paypal.baseUrl' },
          { label: 'Müştəri ID', settingKey: 'paypal.paypal.clientId' },
          {
            label: 'Müştəri gizli açarı',
            kind: 'password',
            settingKey: 'paypal.paypal.secret'
          }
        ]
      },
      {
        title: 'Stripe',
        fields: [
          { label: 'Açıq açar', settingKey: 'stripe.stripe.public_key' },
          { label: 'Gizli açar', kind: 'password', settingKey: 'stripe.stripe.secret_key' }
        ]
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
          { label: 'Host', settingKey: 'mail.mail.mailers.smtp.host' },
          { label: 'Port', kind: 'number', settingKey: 'mail.mail.mailers.smtp.port' },
          {
            label: 'Şifrələmə',
            kind: 'select',
            options: ['tls', 'ssl', ''],
            settingKey: 'mail.mail.mailers.smtp.encryption'
          },
          { label: 'İstifadəçi adı', settingKey: 'mail.mail.mailers.smtp.username' },
          {
            label: 'Şifrə',
            kind: 'password',
            settingKey: 'mail.mail.mailers.smtp.password'
          },
          { label: 'Göndərən ünvanı', settingKey: 'mail.mail.from.address' },
          { label: 'Göndərən adı', settingKey: 'mail.mail.from.name' }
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
          { label: 'Avtomatik SKU', kind: 'switch', settingKey: 'product_setting.sku.auto' },
          {
            label: 'SKU redaktə olunsun',
            kind: 'switch',
            settingKey: 'product_setting.sku.editable'
          },
          { label: 'Prefiks', settingKey: 'product_setting.sku.prefix' },
          { label: 'Suffiks', settingKey: 'product_setting.sku.suffix' }
        ]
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
        fields: [{ label: 'API açarı', kind: 'password', settingKey: 'api_key' }]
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
          {
            label: 'İnteqrasiya aktivdir',
            kind: 'switch',
            settingKey: 'production_integration.enabled'
          },
          {
            label: 'Production baza URL',
            kind: 'url',
            settingKey: 'production_integration.production_base_url'
          },
          { label: 'Client ID', settingKey: 'production_integration.client_id' },
          {
            label: 'Client secret',
            kind: 'password',
            settingKey: 'production_integration.client_secret'
          },
          {
            label: 'POS Production Client secret',
            kind: 'password',
            settingKey: 'production_integration.outbound_client_secret'
          },
          {
            label: 'POS Production Client ID',
            settingKey: 'production_integration.outbound_client_id'
          }
        ]
      },
      {
        title: 'Sinxronizasiya seçimləri',
        fields: [
          {
            label: 'POS məhsulları yarat',
            kind: 'switch',
            settingKey: 'production_integration.scopes:products.create'
          },
          {
            label: 'POS məhsul variantlarını yarat',
            kind: 'switch',
            settingKey: 'production_integration.scopes:product_variants.create'
          },
          {
            label: 'POS məhsul kateqoriyalarını yarat',
            kind: 'switch',
            settingKey: 'production_integration.scopes:product_categories.create'
          },
          {
            label: 'POS-da satışları göndər',
            kind: 'switch',
            settingKey: 'production_integration.scopes:production_orders.sync'
          },
          {
            label: 'Production anbarlarını POS-a aç',
            kind: 'switch',
            settingKey: 'production_integration.scopes:warehouses.sync'
          },
          {
            label: 'POS-dan stok transferlərini göstər',
            kind: 'switch',
            settingKey: 'production_integration.scopes:stock_transfers.create'
          }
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
          {
            label: 'Faktura yaradıldı — sistem',
            kind: 'switch',
            settingKey: 'notification.is_invoice_notification'
          },
          {
            label: 'Faktura yaradıldı — e-poçt',
            kind: 'switch',
            settingKey: 'notification.is_invoice_email'
          },
          {
            label: 'Faktura qaytarma — sistem',
            kind: 'switch',
            settingKey: 'notification.is_invoice_return_notification'
          },
          {
            label: 'Faktura qaytarma — e-poçt',
            kind: 'switch',
            settingKey: 'notification.is_invoice_return_email'
          },
          {
            label: 'Stok xəbərdarlığı — sistem',
            kind: 'switch',
            settingKey: 'notification.alert_quantity_notification'
          },
          {
            label: 'Stok xəbərdarlığı — e-poçt',
            kind: 'switch',
            settingKey: 'notification.alert_quantity_email'
          }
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
          { label: 'Pusher App ID', settingKey: 'pusher.app_id' },
          { label: 'Pusher App açarı', settingKey: 'pusher.app_key' },
          {
            label: 'Pusher App gizli açarı',
            kind: 'password',
            settingKey: 'pusher.app_secret'
          },
          { label: 'Pusher App klasteri', settingKey: 'pusher.app_cluster' }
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
          {
            label: 'Onluq ayırıcı',
            kind: 'select',
            options: [',', '.'],
            settingKey: 'formating.decimal_separator'
          },
          {
            label: 'Onluq sayların sayı',
            kind: 'number',
            settingKey: 'formating.no_of_decimals'
          }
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
interface SectionVisibilityRule {
  any: readonly string[];
  all?: readonly string[];
}

const sectionVisibilityRules: Record<(typeof sectionIds)[number], SectionVisibilityRule> = {
  general: { any: ['general', 'general_settings'] },
  chat: { any: ['chat', 'chat_settings', 'pos_cart'] },
  login: { any: ['login', 'login_settings', 'general_login'] },
  payment: {
    any: ['payment', 'payment_method', 'payment_methods'],
    all: ['paypal', 'stripe']
  },
  smtp: { any: ['smtp', 'smtp_mail', 'mail'] },
  product: { any: ['product', 'product_settings', 'product_setting'] },
  api: { any: ['api', 'api_settings', 'api_key'] },
  production: { any: ['production', 'production_settings', 'production_integration'] },
  notifications: { any: ['notification', 'notifications', 'notification_settings'] },
  pusher: { any: ['pusher', 'pusher_settings'] },
  formatting: { any: ['formatting', 'formating', 'formatting_settings'] },
  'customer-sources': {
    any: ['customer_sources', 'customer_source', 'customer_acquisition']
  }
};
type SettingValue = string | boolean | File;
type SourceItem = Pick<SettingsOption, 'name' | 'sortOrder'>;

function normalizeVisibilityKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s.-]+/g, '_');
}

function isSectionVisible(sectionId: string, allowed: ReadonlySet<string>): boolean {
  const rule = sectionVisibilityRules[sectionId];
  if (!rule) return false;
  return (
    rule.any.some((key) => allowed.has(key)) || Boolean(rule.all?.every((key) => allowed.has(key)))
  );
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function isEnabled(value: unknown): boolean {
  return value === true || ['1', 'yes', 'on', 'true'].includes(String(value).toLowerCase());
}

function readSetting(
  response: SystemSettingsResponse,
  field: SettingField
): SettingValue | undefined {
  const key = field.settingKey;
  if (!key || field.kind === 'password' || field.kind === 'file') return undefined;
  const separator = key.indexOf('.');
  const group = separator === -1 ? '' : key.slice(0, separator);
  const child = separator === -1 ? key : key.slice(separator + 1);
  const groupValue = group ? asRecord(response.settings[group]) : response.settings;
  if (child.startsWith('scopes:')) {
    const scope = child.slice('scopes:'.length);
    const scopes = Array.isArray(groupValue.scopes) ? groupValue.scopes.map(String) : [];
    return scopes.includes(scope);
  }
  const value = groupValue[child];
  if (field.kind === 'switch') return isEnabled(value);
  return value === null || value === undefined ? undefined : String(value);
}

function settingsPayload(
  values: Record<string, SettingValue>,
  dirty: ReadonlySet<string>,
  response: SystemSettingsResponse | null
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const scopeChanges = new Map<string, boolean>();
  for (const key of dirty) {
    const value = values[key];
    const separator = key.indexOf('.');
    const group = separator === -1 ? '' : key.slice(0, separator);
    const child = separator === -1 ? key : key.slice(separator + 1);
    if (child.startsWith('scopes:')) {
      scopeChanges.set(child.slice('scopes:'.length), value === true);
      continue;
    }
    const normalized = typeof value === 'boolean' ? (value ? 'yes' : 'no') : value;
    if (!group) payload[child] = normalized;
    else {
      const target = asRecord(payload[group]);
      target[child] = normalized;
      payload[group] = target;
    }
  }
  if (scopeChanges.size > 0) {
    const existing = asRecord(response?.settings.production_integration).scopes;
    const scopes = new Set(Array.isArray(existing) ? existing.map(String) : []);
    for (const [scope, enabled] of scopeChanges) {
      if (enabled) scopes.add(scope);
      else scopes.delete(scope);
    }
    const target = asRecord(payload.production_integration);
    target.scopes = [...scopes];
    payload.production_integration = target;
  }
  return payload;
}

const settingsFields = [
  ...commonStoreFields,
  ...sections.flatMap((section) => section.groups.flatMap((group) => group.fields))
];

function hydratedValues(response: SystemSettingsResponse): Record<string, SettingValue> {
  return Object.fromEntries(
    settingsFields.flatMap((field) => {
      if (!field.settingKey) return [];
      const value = readSetting(response, field);
      return value === undefined ? [] : [[field.settingKey, value]];
    })
  );
}

function FieldControl({
  field,
  id,
  value,
  onChange
}: {
  field: SettingField;
  id: string;
  value: SettingValue | undefined;
  onChange: (value: SettingValue) => void;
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
          value={String(value ?? '')}
          onChange={(event) => onChange(event.target.value)}
          className='min-h-28'
        />
      ) : field.kind === 'select' ? (
        <select
          id={id}
          value={String(value ?? '')}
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
        <Input
          id={id}
          type='file'
          accept='image/*'
          className='h-auto py-1.5'
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onChange(file);
          }}
        />
      ) : field.kind === 'color' ? (
        <Input
          id={id}
          type='color'
          value={String(value ?? '')}
          onChange={(event) => onChange(event.target.value)}
          className='h-9 w-full p-1'
        />
      ) : (
        <Input
          id={id}
          type={field.kind ?? 'text'}
          value={String(value ?? '')}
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
  items: SourceItem[];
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
            items.map((item) => (
              <div
                key={`${item.name}-${item.sortOrder}`}
                className='grid grid-cols-[1fr_auto] gap-4 border-t border-border px-3 py-2 text-sm'
              >
                <span>{item.name}</span>
                <span className='text-muted-foreground'>{item.sortOrder}</span>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function OtherSettings() {
  const { t, translateNavigation } = useI18n();
  const [sectionId, setSectionId] = useQueryState(
    'section',
    parseAsStringLiteral(sectionIds).withDefault('general')
  );
  const [values, setValues] = useState<Record<string, SettingValue>>({});
  const [sources, setSources] = useState<Record<string, SourceItem[]>>({});
  const [newSources, setNewSources] = useState<Record<string, SourceItem[]>>({});
  const [remote, setRemote] = useState<SystemSettingsResponse | null>(null);
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const visibleSections = useMemo(() => {
    if (!remote) return [];
    if (remote.visibleSections === null) return sections;
    const allowed = new Set(remote.visibleSections.map(normalizeVisibilityKey));
    return sections.filter((section) => isSectionVisible(section.id, allowed));
  }, [remote]);
  const activeSection =
    visibleSections.find((section) => section.id === sectionId) ?? visibleSections[0];
  const activeSectionId = activeSection?.id;
  const groups: SettingGroup[] = activeSection
    ? [
        ...activeSection.groups,
        ...(activeSection.id === 'general'
          ? [{ title: 'Mağaza məlumatları', fields: commonStoreFields }]
          : [])
      ]
    : [];

  const canSave = useMemo(
    () => dirtyKeys.size > 0 || Object.values(newSources).some((items) => items.length > 0),
    [dirtyKeys, newSources]
  );

  useEffect(() => {
    if (activeSectionId && activeSectionId !== sectionId) void setSectionId(activeSectionId);
  }, [activeSectionId, sectionId, setSectionId]);

  useEffect(() => {
    let active = true;
    getSystemSettings()
      .then((response) => {
        if (!active) return;
        setRemote(response);
        setValues(hydratedValues(response));
        setSources({
          'Sosial şəbəkələr': response.socialNetworks.map(({ name, sortOrder }) => ({
            name,
            sortOrder
          })),
          'Partnyor mağazalar': response.partnerStores.map(({ name, sortOrder }) => ({
            name,
            sortOrder
          }))
        });
        setError('');
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : String(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function updateValue(key: string, value: SettingValue) {
    setValues((current) => ({ ...current, [key]: value }));
    setDirtyKeys((current) => new Set(current).add(key));
    setSaved(false);
  }

  async function saveSettings() {
    setSaving(true);
    setSaved(false);
    try {
      const payload = settingsPayload(values, dirtyKeys, remote);
      const social = newSources['Sosial şəbəkələr'] ?? [];
      const partners = newSources['Partnyor mağazalar'] ?? [];
      if (social.length > 0) {
        payload.customer_acquisition_social_networks = {
          new: social.map(({ name, sortOrder }) => ({
            name,
            status: 'active',
            sort_order: sortOrder
          }))
        };
      }
      if (partners.length > 0) {
        payload.customer_acquisition_partner_stores = {
          new: partners.map(({ name, sortOrder }) => ({
            name,
            status: 'active',
            sort_order: sortOrder
          }))
        };
      }
      await updateSystemSettings(payload, remote?.snapshot);
      const response = await getSystemSettings();
      setRemote(response);
      setValues(hydratedValues(response));
      setSources({
        'Sosial şəbəkələr': response.socialNetworks.map(({ name, sortOrder }) => ({
          name,
          sortOrder
        })),
        'Partnyor mağazalar': response.partnerStores.map(({ name, sortOrder }) => ({
          name,
          sortOrder
        }))
      });
      setDirtyKeys(new Set());
      setNewSources({});
      setError('');
      setSaved(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setSaving(false);
    }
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
              {visibleSections.map((section) => (
                <Button
                  key={section.id}
                  type='button'
                  variant={section.id === activeSectionId ? 'secondary' : 'ghost'}
                  onClick={() => void setSectionId(section.id)}
                  aria-current={section.id === activeSectionId ? 'page' : undefined}
                  className='min-w-max justify-start lg:w-full lg:min-w-0'
                >
                  <span className='truncate'>{section.title}</span>
                </Button>
              ))}
            </CardContent>
          </Card>
        </nav>

        <div className='grid min-w-0 content-start gap-5'>
          <div className='flex flex-wrap items-start justify-between gap-3'>
            <div>
              <h2 className='text-xl font-semibold'>{activeSection?.title ?? 'Digər'}</h2>
              {activeSection ? (
                <p className='text-muted-foreground mt-1 text-sm'>{activeSection.description}</p>
              ) : null}
            </div>
            <Button
              disabled={loading || saving || !remote || !activeSection || !canSave}
              onClick={() => void saveSettings()}
            >
              {saving ? 'Yadda saxlanılır…' : 'Yadda saxla'}
            </Button>
          </div>
          {loading ? (
            <p role='status' className='text-sm text-muted-foreground'>
              {t('branch.loading')}
            </p>
          ) : error && !remote ? (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          ) : !activeSection ? (
            <p role='alert' className='text-sm text-destructive'>
              Bu tənzimləmə bölmələrinə giriş icazəsi yoxdur.
            </p>
          ) : (
            <>
              {error ? (
                <p role='alert' className='text-sm text-destructive'>
                  {error}
                </p>
              ) : null}
              {saved ? (
                <p role='status' className='text-sm text-emerald-700'>
                  Tənzimləmələr yadda saxlanıldı.
                </p>
              ) : null}
              {groups.map((group, groupIndex) =>
                activeSection.id === 'customer-sources' && group.title !== 'Mağaza məlumatları' ? (
                  <SourceTable
                    key={group.title}
                    title={group.title}
                    items={sources[group.title] ?? []}
                    onAdd={(name) => {
                      const currentItems = sources[group.title] ?? [];
                      const item: SourceItem = {
                        name,
                        sortOrder:
                          currentItems.length === 0
                            ? 0
                            : Math.max(...currentItems.map((source) => source.sortOrder)) + 1
                      };
                      setSources((current) => ({
                        ...current,
                        [group.title]: [...(current[group.title] ?? []), item]
                      }));
                      setNewSources((current) => ({
                        ...current,
                        [group.title]: [...(current[group.title] ?? []), item]
                      }));
                      setSaved(false);
                    }}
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
                          field.settingKey ?? `${activeSection.id}-${groupIndex}-${fieldIndex}`;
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
            </>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
