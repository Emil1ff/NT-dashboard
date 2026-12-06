export type DocumentFieldValue = string | number | boolean | null;
export type DocumentFieldValues = Record<string, DocumentFieldValue>;
export interface DocumentChoice {
  value: string | number;
  label: string;
}
export interface DocumentProductChoice {
  key: string;
  title: string;
  code?: string;
  fields: DocumentFieldValues;
}
export interface DocumentEditorData {
  version: string;
  can_add?: boolean;
  fields: DocumentFieldValues;
  choices: Record<string, DocumentChoice[]>;
  rows: {
    id: number;
    title?: string;
    fields: DocumentFieldValues;
    minimum?: number;
    can_remove?: boolean;
  }[];
}
export interface DocumentEditorPatch {
  version: string;
  fields: DocumentFieldValues;
  rows: { id: number; fields?: DocumentFieldValues; remove?: boolean }[];
  added?: { key: string; fields: DocumentFieldValues }[];
}
