import type { TranslationKey } from '@core/i18n/i18n';

export interface Attachment {
  id: string;
  name: string;
  size: number;
  type: string;
}

export interface Message {
  id: string;
  sender: 'user' | 'contact';
  author?: string;
  authorKey?: TranslationKey;
  text?: string;
  textKey?: TranslationKey;
  timestamp: string;
  timestampKey?: TranslationKey;
  attachments?: Attachment[];
}

export type ConversationStatus = 'online' | 'offline';

export interface Conversation {
  id: string;
  contactName: string;
  nameKey: TranslationKey;
  titleKey: TranslationKey;
  status: ConversationStatus;
  unread: number;
  initials: string;
  messages: Message[];
  quickReplyKeys: TranslationKey[];
  autoReplyKeys: TranslationKey[];
}
