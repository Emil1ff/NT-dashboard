import type { TranslationKey } from '@core/i18n/i18n';
import type { Message } from './chatTypes';

type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function getMessageAuthor(message: Message, t: Translate): string {
  return message.authorKey ? t(message.authorKey) : (message.author ?? '');
}

export function getMessageText(message: Message, t: Translate): string {
  return message.textKey ? t(message.textKey) : (message.text ?? '');
}

export function getMessageTimestamp(message: Message, t: Translate): string {
  return message.timestampKey ? t(message.timestampKey) : message.timestamp;
}
