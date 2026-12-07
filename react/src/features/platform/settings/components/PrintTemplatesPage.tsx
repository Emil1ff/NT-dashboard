'use client';

import { useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useStore } from '@tanstack/react-form';
import { toast } from 'sonner';
import { useAccess } from '@core/access/AccessProvider';
import { useI18n } from '@core/i18n/I18nProvider';
import PageContainer from '@core/layout/PageContainer';
import { usePosBranch } from '@core/layout/PosBranchGate';
import { Button } from '@shared/components/ui/Button';
import { Input } from '@shared/components/ui/Input';
import { Textarea } from '@shared/components/ui/Textarea';
import { useAppForm } from '@shared/lib/form';
import {
  getPrintTemplates,
  previewPrintTemplate,
  resetPrintTemplate,
  savePrintTemplate,
  type PrintBlock,
  type PrintDefinition,
  type PrintDocument,
  type PrintTemplateCatalog,
  type PrintTemplateLabels,
  type PrintTemplateSettings
} from '@services/api/settings/printTemplatesApi';
import { printTemplateSchema } from '../schemas/printTemplateSchema';

const documents = ['receipt', 'invoice'] as const;
const languages = ['az', 'en', 'ru'] as const;
const alignments = ['left', 'center', 'right'] as const;

export function PrintTemplatesPage() {
  const { locale, t } = useI18n();
  const { selectedBranch } = usePosBranch();
  const [documentType, setDocumentType] = useState<PrintDocument>('receipt');
  const queryKey = ['print-templates', selectedBranch.id, locale] as const;
  const client = useQueryClient();
  const query = useQuery({ queryKey, queryFn: ({ signal }) => getPrintTemplates(signal) });
  const data = query.data;
  const label = data ? printLabel(data.labels, 'title') : t('navigation.Çap şablonları');

  return (
    <PageContainer pageTitle={label}>
      {query.isPending && <p role='status'>{t('common.loading')}</p>}
      {query.error && (
        <div role='alert' className='space-y-3'>
          <p>{query.error.message}</p>
          <Button variant='outline' onClick={() => void query.refetch()}>
            {t('common.tryAgain')}
          </Button>
        </div>
      )}
      {data && (
        <div className='space-y-4 pb-4'>
          <div
            aria-label={printLabel(data.labels, 'document_choice')}
            role='group'
            className='flex gap-2'
          >
            {documents.map((type) => (
              <Button
                key={type}
                aria-pressed={type === documentType}
                variant={type === documentType ? 'default' : 'outline'}
                onClick={() => setDocumentType(type)}
              >
                {printLabel(data.labels, type)}
              </Button>
            ))}
          </div>
          <TemplateEditor
            key={[
              selectedBranch.id,
              locale,
              documentType,
              data.documents[documentType].revision
            ].join(':')}
            data={data}
            documentType={documentType}
            onSaved={(next) =>
              client.setQueryData<PrintTemplateSettings>(queryKey, (current) =>
                current
                  ? { ...current, documents: { ...current.documents, [documentType]: next } }
                  : current
              )
            }
          />
        </div>
      )}
    </PageContainer>
  );
}

function printLabel(labels: PrintTemplateLabels, key: string, value?: string) {
  const label = labels[key];
  if (typeof label === 'string') return label;
  return (value && label?.[value]) || value || key;
}

function TemplateEditor({
  data,
  documentType,
  onSaved
}: {
  data: PrintTemplateSettings;
  documentType: PrintDocument;
  onSaved: (next: PrintTemplateSettings['documents'][PrintDocument]) => void;
}) {
  const { can } = useAccess();
  const template = data.documents[documentType];
  const { catalog, labels } = data;
  const label = (key: string, value?: string) => printLabel(labels, key, value);
  const canEdit = can('settings.print_templates.update');
  const canPreview = can('settings.print_templates.preview');
  const canReset = can('settings.print_templates.reset');
  const form = useAppForm({
    defaultValues: { definition: template.definition },
    validators: { onSubmit: printTemplateSchema },
    onSubmit: async () => {
      if (canEdit && changed && !busy) await run('save');
    }
  });
  const draft = useStore(form.store, (state) => state.values.definition);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [newBlock, setNewBlock] = useState('');
  const changed = JSON.stringify(draft) !== JSON.stringify(template.definition);
  const available = Object.entries(catalog.blocks).filter(
    ([type, rule]) => rule.multiple || !draft.blocks.some((block) => block.type === type)
  );

  function edit(next: PrintDefinition) {
    form.setFieldValue('definition', next);
    setPreview('');
    setError('');
  }

  function editBlock(index: number, block: PrintBlock) {
    edit({
      ...draft,
      blocks: draft.blocks.map((item, position) => (position === index ? block : item))
    });
  }

  function addBlock() {
    const specification = catalog.blocks[newBlock];
    if (!specification || draft.blocks.length >= catalog.limits.blocks) return;
    const block: PrintBlock = {
      id: crypto.randomUUID(),
      type: newBlock,
      enabled: true,
      align: 'left'
    };
    if (specification.fields.length) block.fields = specification.fields;
    if (newBlock === 'text') block.text = { az: '', en: '', ru: '' };
    if (newBlock === 'spacer') block.height = 1;
    edit({ ...draft, blocks: [...draft.blocks, block] });
    setNewBlock('');
  }

  async function run(action: 'preview' | 'save' | 'reset') {
    setError('');
    setBusy(true);
    try {
      if (action === 'preview') {
        setPreview((await previewPrintTemplate(draft)).html);
      } else {
        const next =
          action === 'save'
            ? await savePrintTemplate(draft, template.revision)
            : await resetPrintTemplate(documentType, template.revision);
        edit(next.definition);
        onSaved(next);
        toast.success(label(action === 'save' ? 'saved' : 'reset_done'));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : label('request_failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,0.8fr)]'>
      <section className='space-y-4 rounded-xl border bg-card p-4'>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
          className='space-y-4'
        >
          <fieldset disabled={!canEdit || busy} className='space-y-4'>
            <legend className='mb-3 font-semibold'>{label('layout_settings')}</legend>
            <div className='grid gap-3 sm:grid-cols-2'>
              <OptionField
                label={label('paper')}
                value={draft.paper}
                options={catalog.papers[documentType]}
                optionLabel={(value) => label('papers', value)}
                onChange={(paper) => edit({ ...draft, paper })}
              />
              <OptionField
                label={label('language')}
                value={draft.language}
                options={catalog.languages}
                optionLabel={(value) => label('languages', value)}
                onChange={(language) => edit({ ...draft, language })}
              />
              <OptionField
                label={label('font')}
                value={draft.font.family}
                options={catalog.fonts}
                optionLabel={(value) => label('fonts', value)}
                onChange={(family) => edit({ ...draft, font: { ...draft.font, family } })}
              />
              <LabeledField label={label('font_size')}>
                <Input
                  type='number'
                  min={8}
                  max={24}
                  required
                  value={draft.font.size || ''}
                  onChange={(event) =>
                    edit({ ...draft, font: { ...draft.font, size: Number(event.target.value) } })
                  }
                />
              </LabeledField>
            </div>
            <h2 className='font-semibold'>{label('block_order')}</h2>
            {draft.blocks.map((block, index) => (
              <BlockEditor
                key={block.id}
                block={block}
                catalog={catalog}
                labels={labels}
                onChange={(next) => editBlock(index, next)}
                onMove={(offset) => edit({ ...draft, blocks: move(draft.blocks, index, offset) })}
                canMoveUp={index > 0}
                canMoveDown={index < draft.blocks.length - 1}
                onRemove={() =>
                  edit({ ...draft, blocks: draft.blocks.filter((item) => item.id !== block.id) })
                }
              />
            ))}
            {canEdit && available.length > 0 && draft.blocks.length < catalog.limits.blocks && (
              <div className='flex items-end gap-2'>
                <OptionField
                  label={label('add_block')}
                  value={newBlock}
                  options={['', ...available.map(([type]) => type)]}
                  optionLabel={(value) => (value ? label('blocks', value) : '—')}
                  onChange={setNewBlock}
                />
                <Button type='button' variant='outline' disabled={!newBlock} onClick={addBlock}>
                  {label('add_block')}
                </Button>
              </div>
            )}
          </fieldset>
          <p className='text-sm text-muted-foreground'>
            {label(!canEdit ? 'read_only' : changed ? 'unsaved' : 'saved_state')}
          </p>
          {error && (
            <p role='alert' className='text-sm text-destructive'>
              {error}
            </p>
          )}
          <div className='flex flex-wrap gap-2'>
            {canEdit && (
              <Button type='submit' disabled={!changed || busy}>
                {label('save_button')}
              </Button>
            )}
            {canReset && (
              <Button
                type='button'
                variant='outline'
                disabled={busy || (!template.is_custom && !changed)}
                onClick={() => void run('reset')}
              >
                {label('reset_button')}
              </Button>
            )}
            {canPreview && (
              <Button
                type='button'
                variant='outline'
                disabled={busy}
                onClick={() => void run('preview')}
              >
                {label('live_preview')}
              </Button>
            )}
          </div>
        </form>
      </section>
      {canPreview && (
        <section className='space-y-2 rounded-xl border bg-card p-4'>
          <h2 className='font-semibold'>{label('live_preview')}</h2>
          <p className='text-sm text-muted-foreground'>{label('preview_hint')}</p>
          {preview && (
            <iframe
              title={label('live_preview')}
              sandbox=''
              srcDoc={preview}
              className='h-140 w-full rounded-lg border bg-white'
            />
          )}
        </section>
      )}
    </div>
  );
}

function BlockEditor({
  block,
  catalog,
  labels,
  onChange,
  onMove,
  canMoveUp,
  canMoveDown,
  onRemove
}: {
  block: PrintBlock;
  catalog: PrintTemplateCatalog;
  labels: PrintTemplateLabels;
  onChange: (block: PrintBlock) => void;
  onMove: (offset: number) => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onRemove: () => void;
}) {
  const label = (key: string, value?: string) => printLabel(labels, key, value);
  const rule = catalog.blocks[block.type];
  const fieldOrder = block.field_order ?? [
    ...(block.fields ?? []),
    ...rule.fields.filter((field) => !block.fields?.includes(field))
  ];
  return (
    <details className='rounded-lg border p-3'>
      <summary className='cursor-pointer text-sm font-medium'>
        {label('blocks', block.type)}
      </summary>
      <div className='mt-3 space-y-3'>
        <div className='flex flex-wrap items-center gap-2'>
          <label className='flex min-h-9 items-center gap-2 text-sm'>
            <input
              type='checkbox'
              checked={block.enabled}
              disabled={rule.required}
              onChange={(event) => onChange({ ...block, enabled: event.target.checked })}
            />
            {label('show_block')}
          </label>
          <MoveButtons labels={labels} up={canMoveUp} down={canMoveDown} onMove={onMove} />
          {!rule.required && (
            <Button type='button' size='sm' variant='ghost' onClick={onRemove}>
              {label('remove_block')}
            </Button>
          )}
        </div>
        <div className='grid gap-3 sm:grid-cols-2'>
          <OptionField
            label={label('alignment')}
            value={block.align}
            options={alignments}
            optionLabel={(value) => label('alignments', value)}
            onChange={(align) => onChange({ ...block, align })}
          />
          <LabeledField label={label('font_size')}>
            <Input
              type='number'
              min={8}
              max={24}
              placeholder={label('inherit_font')}
              value={block.font_size ?? ''}
              onChange={(event) =>
                onChange({
                  ...block,
                  font_size: event.target.value ? Number(event.target.value) : undefined
                })
              }
            />
          </LabeledField>
        </div>
        {fieldOrder.map((field, index) => {
          const selected = block.fields?.includes(field) ?? false;
          const required =
            rule.required_fields?.includes(field) || (selected && block.fields?.length === 1);
          function changeOrder(nextOrder: string[], visible: string[]) {
            onChange({
              ...block,
              field_order: nextOrder,
              fields: nextOrder.filter((item) => visible.includes(item))
            });
          }
          return (
            <div key={field} className='flex items-center justify-between gap-2 border-t pt-1'>
              <label className='flex items-center gap-2 text-sm'>
                <input
                  type='checkbox'
                  disabled={required}
                  checked={selected}
                  onChange={() =>
                    changeOrder(
                      fieldOrder,
                      selected
                        ? (block.fields ?? []).filter((name) => name !== field)
                        : [...(block.fields ?? []), field]
                    )
                  }
                />
                {label('fields', field)}
              </label>
              <MoveButtons
                labels={labels}
                up={index > 0}
                down={index < fieldOrder.length - 1}
                onMove={(offset) =>
                  changeOrder(move(fieldOrder, index, offset), block.fields ?? [])
                }
              />
            </div>
          );
        })}
        {block.text &&
          languages.map((language) => (
            <LabeledField key={language} label={label('languages', language)}>
              <Textarea
                value={block.text?.[language] ?? ''}
                maxLength={catalog.limits.text_length}
                onChange={(event) =>
                  onChange({ ...block, text: { ...block.text, [language]: event.target.value } })
                }
              />
            </LabeledField>
          ))}
        {block.height !== undefined && (
          <LabeledField label={label('spacing')}>
            <Input
              type='number'
              min={1}
              max={10}
              required
              value={block.height || ''}
              onChange={(event) => onChange({ ...block, height: Number(event.target.value) })}
            />
          </LabeledField>
        )}
      </div>
    </details>
  );
}

function LabeledField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className='grid gap-1.5 text-sm font-medium'>
      {label}
      {children}
    </label>
  );
}

function OptionField<T extends string>({
  label,
  value,
  options,
  optionLabel,
  onChange
}: {
  label: string;
  value: T;
  options: readonly T[];
  optionLabel: (value: T) => string;
  onChange: (value: T) => void;
}) {
  return (
    <LabeledField label={label}>
      <select
        className='h-9 rounded-lg border bg-background px-2 text-sm'
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((item) => (
          <option key={item} value={item}>
            {optionLabel(item)}
          </option>
        ))}
      </select>
    </LabeledField>
  );
}

function MoveButtons({
  labels,
  up,
  down,
  onMove
}: {
  labels: PrintTemplateLabels;
  up: boolean;
  down: boolean;
  onMove: (offset: number) => void;
}) {
  return (
    <div className='flex gap-1'>
      <Button
        type='button'
        size='sm'
        variant='outline'
        aria-label={printLabel(labels, 'move_up')}
        disabled={!up}
        onClick={() => onMove(-1)}
      >
        ↑
      </Button>
      <Button
        type='button'
        size='sm'
        variant='outline'
        aria-label={printLabel(labels, 'move_down')}
        disabled={!down}
        onClick={() => onMove(1)}
      >
        ↓
      </Button>
    </div>
  );
}

function move<T>(items: T[], index: number, offset: number) {
  const reordered = [...items];
  const [item] = reordered.splice(index, 1);
  reordered.splice(index + offset, 0, item);
  return reordered;
}
