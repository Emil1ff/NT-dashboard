import { apiGet, apiPost, apiPut } from '@services/api/core/apiClient';

export type PrintDocument = 'receipt' | 'invoice';
export type PrintLanguage = 'az' | 'en' | 'ru';
export type PrintBlock = {
  id: string;
  type: string;
  enabled: boolean;
  align: 'left' | 'center' | 'right';
  font_size?: number;
  fields?: string[];
  field_order?: string[];
  text?: Partial<Record<PrintLanguage, string>>;
  height?: number;
};
export type PrintDefinition = {
  version: number;
  document_type: PrintDocument;
  paper: string;
  language: string;
  font: { family: string; size: number };
  blocks: PrintBlock[];
};
type PrintTemplate = { revision: number; is_custom: boolean; definition: PrintDefinition };
export type PrintTemplateCatalog = {
  blocks: Record<
    string,
    { fields: string[]; required: boolean; required_fields?: string[]; multiple: boolean }
  >;
  papers: Record<PrintDocument, string[]>;
  languages: string[];
  fonts: string[];
  limits: { blocks: number; text_length: number };
};
export type PrintTemplateLabels = Record<string, string | Record<string, string>>;
export type PrintTemplateSettings = {
  catalog: PrintTemplateCatalog;
  labels: PrintTemplateLabels;
  documents: Record<PrintDocument, PrintTemplate>;
};

const path = 'api/v100/admin/print-templates';

export function getPrintTemplates(signal: AbortSignal) {
  return apiGet<PrintTemplateSettings>(path, { signal });
}

export function savePrintTemplate(definition: PrintDefinition, revision: number) {
  return apiPut<PrintTemplate>(path + '/' + definition.document_type, {
    definition,
    expected_revision: revision
  });
}

export function resetPrintTemplate(document: PrintDocument, revision: number) {
  return apiPost<PrintTemplate>(path + '/' + document + '/reset', { expected_revision: revision });
}

export function previewPrintTemplate(definition: PrintDefinition) {
  return apiPost<{ html: string }>(path + '/' + definition.document_type + '/preview', {
    definition
  });
}
