'use client';

import * as React from 'react';
import { useChat } from '@ai-sdk/react';
import { Badge } from '@shared/components/ui/Badge';
import { Button } from '@shared/components/ui/Button';
import { LoadingButton } from '@shared/components/ui/LoadingButton';
import { Icons } from '@shared/components/Icons';
import { cn } from '@shared/lib/utils';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport
} from '@shared/components/ui/MessageScroller';
import { Message, MessageAvatar, MessageContent } from '@shared/components/ui/Message';
import { Bubble, BubbleContent } from '@shared/components/ui/Bubble';
import { Marker, MarkerContent, MarkerIcon } from '@shared/components/ui/Marker';
import { createDemoChat, type DemoUIMessage } from '../aiChatData';
import { useI18n } from '@core/i18n/I18nProvider';

type ToolPart = {
  type: string;
  toolName?: string;
  state: 'input-streaming' | 'input-available' | 'output-available' | 'output-error';
  input?: unknown;
  output?: unknown;
  errorText?: string;
};

function ToolMarker({ part }: { part: ToolPart }) {
  const { t } = useI18n();
  const name = part.toolName ?? part.type.replace(/^tool-/, '');
  const running = part.state === 'input-streaming' || part.state === 'input-available';
  const done = part.state === 'output-available';
  const errored = part.state === 'output-error';

  return (
    <div className='flex flex-col gap-1.5'>
      <Marker>
        <MarkerIcon>
          <Icons.code />
        </MarkerIcon>
        {running ? (
          <MarkerContent className='shimmer'>{t('aiChat.tool.running', { name })}</MarkerContent>
        ) : (
          <MarkerContent>
            {t(errored ? 'aiChat.tool.failed' : 'aiChat.tool.called')}{' '}
            <span className='text-foreground font-medium'>{name}</span>
          </MarkerContent>
        )}
      </Marker>
      {done && part.output != null && (
        <Bubble variant='outline'>
          <BubbleContent>
            <pre className='overflow-x-auto font-mono text-xs'>
              {JSON.stringify(part.output, null, 2)}
            </pre>
          </BubbleContent>
        </Bubble>
      )}
      {errored && part.errorText && <p className='text-destructive text-sm'>{part.errorText}</p>}
    </div>
  );
}

export function AiChatDemo() {
  const { locale } = useI18n();

  return <LocalizedAiChatDemo key={locale} />;
}

function LocalizedAiChatDemo() {
  const { t } = useI18n();
  const demoChat = React.useMemo(() => createDemoChat(t), [t]);
  const initialMessages = React.useMemo(() => demoChat.get(0), [demoChat]);
  const chatTransport = React.useMemo(() => demoChat.transport({ delayMs: 30 }), [demoChat]);
  const { messages, sendMessage, status, setMessages } = useChat<DemoUIMessage>({
    messages: initialMessages,
    transport: chatTransport
  });

  const nextMessage = demoChat.next(messages);
  const isBusy = status === 'submitted' || status === 'streaming';
  const statusLabel = {
    ready: t('aiChat.status.ready'),
    submitted: t('aiChat.status.submitted'),
    streaming: t('aiChat.status.streaming'),
    error: t('aiChat.status.error')
  }[status];

  return (
    <div className='relative flex flex-1'>
      <div className='bg-card absolute inset-0 mx-auto flex w-full max-w-2xl flex-col overflow-hidden rounded-xl border'>
        <div className='flex shrink-0 items-center gap-2 border-b px-4 py-3'>
          <div className='bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg'>
            <Icons.sparkles className='size-4' />
          </div>
          <div className='min-w-0'>
            <p className='text-sm font-medium'>{t('aiChat.title')}</p>
            <p className='text-muted-foreground text-xs'>{t('aiChat.description')}</p>
          </div>
          <Badge variant='outline' className='ml-auto capitalize'>
            {statusLabel}
          </Badge>
        </div>

        <MessageScrollerProvider defaultScrollPosition='end' scrollPreviousItemPeek={64}>
          <MessageScroller className='min-h-0 flex-1'>
            <MessageScrollerViewport>
              <MessageScrollerContent className='px-4 py-4'>
                {messages.length === 0 ? (
                  <div className='text-muted-foreground flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm'>
                    <Icons.sparkles className='size-8' />
                    <p>
                      {t('aiChat.emptyPrefix')}{' '}
                      <span className='text-foreground font-medium'>{t('aiChat.action.send')}</span>{' '}
                      {t('aiChat.emptySuffix')}
                    </p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isUser = message.role === 'user';
                    return (
                      <MessageScrollerItem
                        key={message.id}
                        messageId={message.id}
                        scrollAnchor={isUser}
                      >
                        <Message align={isUser ? 'end' : 'start'}>
                          <MessageAvatar
                            className={cn(
                              'size-8 self-start',
                              isUser
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-primary/10 text-primary'
                            )}
                          >
                            {isUser ? (
                              <Icons.user className='size-4' />
                            ) : (
                              <Icons.sparkles className='size-4' />
                            )}
                          </MessageAvatar>
                          <MessageContent>
                            {message.parts.map((part, i) => {
                              const key = `${message.id}-${i}`;
                              if (part.type === 'text') {
                                return (
                                  <Bubble
                                    key={key}
                                    variant={isUser ? 'default' : 'muted'}
                                    align={isUser ? 'end' : 'start'}
                                  >
                                    <BubbleContent className='whitespace-pre-wrap'>
                                      {part.text}
                                    </BubbleContent>
                                  </Bubble>
                                );
                              }
                              if (part.type === 'reasoning') {
                                return (
                                  <Marker key={key}>
                                    <MarkerIcon>
                                      <Icons.sparkles />
                                    </MarkerIcon>
                                    <MarkerContent className='italic'>{part.text}</MarkerContent>
                                  </Marker>
                                );
                              }
                              if (part.type === 'dynamic-tool' || part.type.startsWith('tool-')) {
                                return <ToolMarker key={key} part={part as unknown as ToolPart} />;
                              }
                              return null;
                            })}
                          </MessageContent>
                        </Message>
                      </MessageScrollerItem>
                    );
                  })
                )}

                {status === 'submitted' && (
                  <MessageScrollerItem messageId='pending'>
                    <Message align='start'>
                      <MessageAvatar className='bg-primary/10 text-primary size-8 self-start'>
                        <Icons.sparkles className='size-4' />
                      </MessageAvatar>
                      <MessageContent>
                        <Marker>
                          <MarkerContent className='shimmer'>{t('aiChat.thinking')}</MarkerContent>
                        </Marker>
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                )}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>

        <div className='flex shrink-0 items-center gap-2 border-t px-4 py-3'>
          <Button
            variant='outline'
            size='sm'
            onClick={() => setMessages(demoChat.get(0))}
            disabled={isBusy || messages.length === 0}
          >
            {t('aiChat.action.restart')}
          </Button>
          <LoadingButton
            className='ml-auto'
            loading={isBusy}
            loadingLabel={t('aiChat.streamingResponse')}
            disabled={!nextMessage}
            onClick={() => {
              if (nextMessage) void sendMessage(nextMessage);
            }}
          >
            {nextMessage ? (
              <>
                <Icons.send className='size-4' /> {t('aiChat.action.sendNext')}
              </>
            ) : (
              t('aiChat.endOfDemo')
            )}
          </LoadingButton>
        </div>
      </div>
    </div>
  );
}
