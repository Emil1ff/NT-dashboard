import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIMessage } from 'ai';
import type { TranslationKey } from '@core/i18n/i18n';

type Tools = {
  getRevenue: {
    input: { period: string };
    output: {
      period: string;
      revenue: number;
      changePct: number;
      topDriver: string;
    };
  };
};

/** The message shape for this demo (typed tools, no data parts). */
export type DemoUIMessage = UIMessage<unknown, Record<string, never>, Tools>;

/**
 * A scripted AI conversation. It streams through the real `useChat` lifecycle
 * via `transport()` — no model, API route, network request, or API key. The
 * script shows off reasoning, a tool call, and streamed text across two turns.
 */
type Translate = (key: TranslationKey, values?: Record<string, string | number>) => string;

export function createDemoChat(t: Translate) {
  return createChat<DemoUIMessage>()
    .user(t('aiChat.seed.userRevenue'))
    .sleep(500)
    .assistant(({ writer }) => {
      writer.reasoning(t('aiChat.seed.reasoningRevenue'));
      writer
        .tool('getRevenue', {
          title: t('aiChat.seed.toolTitle'),
          input: { period: 'last-month' }
        })
        .sleep(900)
        .output({
          period: 'last-month',
          revenue: 1250,
          changePct: 12.5,
          topDriver: t('aiChat.seed.returningCustomers')
        });
      writer.text(t('aiChat.seed.assistantRevenueTrend'));
      writer.text(t('aiChat.seed.assistantRevenueDriver'));
    })
    .user(t('aiChat.seed.userFocus'))
    .sleep(500)
    .assistant(({ writer }) => {
      writer.reasoning(t('aiChat.seed.reasoningFocus'));
      writer.text(t('aiChat.seed.assistantFocus'));
    });
}
