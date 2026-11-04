'use client';

import { useMemo, useState } from 'react';
import { Icons } from '@shared/components/Icons';
import { motion } from 'motion/react';
import { Avatar, AvatarFallback } from '@shared/components/ui/Avatar';
import { Badge } from '@shared/components/ui/Badge';
import { Input } from '@shared/components/ui/Input';
import { cn } from '@shared/lib/utils';
import { useI18n } from '@core/i18n/I18nProvider';
import type { Conversation } from '../utils/chatTypes';
import { getMessageAuthor, getMessageText } from '../utils/chatText';

const statusDotColor = {
  online: 'bg-green-500',
  offline: 'bg-red-500'
} as const;

interface ConversationListProps {
  conversations: Conversation[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function ConversationList({ conversations, selectedId, onSelect }: ConversationListProps) {
  const { t, tp } = useI18n();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return conversations;
    const q = search.toLowerCase();
    return conversations.filter((conversation) => {
      const name = t(conversation.nameKey).toLowerCase();
      const title = t(conversation.titleKey).toLowerCase();
      return name.includes(q) || title.includes(q);
    });
  }, [conversations, search, t]);

  return (
    <div className='border-border/40 bg-background/75 hidden h-full flex-col gap-4 overflow-hidden rounded-2xl border p-3 backdrop-blur lg:col-start-1 lg:col-end-2 lg:flex lg:rounded-3xl lg:p-4'>
      <div className='flex items-center justify-between gap-3'>
        <div>
          <p className='text-foreground text-sm font-semibold'>{t('chat.title')}</p>
          <p className='text-muted-foreground text-xs'>
            {tp('chat.activeConversation', conversations.length)}
          </p>
        </div>
        <Badge
          variant='outline'
          className='bg-primary/15 text-primary hover:bg-primary/15 hover:text-primary border-border/50 rounded-full border px-3 py-1 text-[0.7rem] tracking-[0.24em] uppercase'
        >
          {t('chat.live')}
        </Badge>
      </div>

      <label htmlFor='messenger-search' className='sr-only'>
        {t('chat.searchConversations')}
      </label>
      <div className='relative'>
        <Icons.search
          className='text-muted-foreground/70 pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2'
          aria-hidden='true'
        />
        <Input
          id='messenger-search'
          type='search'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('chat.searchConversations')}
          className='border-border/40 bg-background/60 text-foreground placeholder:text-muted-foreground/70 focus-visible:ring-primary/40 w-full rounded-2xl pl-10 text-sm focus-visible:ring-2'
        />
      </div>

      <div
        className='flex-1 space-y-2 overflow-y-auto pr-1'
        aria-label={t('chat.conversationList')}
        role='list'
      >
        {filtered.length === 0 ? (
          <p className='text-muted-foreground py-8 text-center text-xs'>
            {t('chat.noConversations')}
          </p>
        ) : null}
        {filtered.map((conversation) => {
          const isActive = conversation.id === selectedId;
          const lastMessage = conversation.messages[conversation.messages.length - 1];
          return (
            <motion.button
              key={conversation.id}
              type='button'
              onClick={() => onSelect(conversation.id)}
              aria-current={isActive ? 'true' : undefined}
              className={cn(
                'focus-visible:ring-primary/50 group focus-visible:ring-offset-background relative flex w-full items-start gap-3 rounded-2xl border border-transparent p-3 text-left transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
                isActive
                  ? 'border-primary/40 bg-primary/10'
                  : 'bg-background/70 hover:border-border/40 hover:bg-muted/40'
              )}
              role='listitem'
            >
              <div className='relative shrink-0'>
                <Avatar className='border-border/40 bg-background/80 text-foreground h-10 w-10 rounded-2xl border'>
                  <AvatarFallback className='bg-primary/15 text-primary rounded-2xl text-sm font-medium'>
                    {conversation.initials}
                  </AvatarFallback>
                </Avatar>
                <span
                  className={cn(
                    'border-background absolute right-0 bottom-0 inline-flex h-3 w-3 rounded-full border-2',
                    statusDotColor[conversation.status]
                  )}
                  aria-label={t(
                    conversation.status === 'online' ? 'chat.status.online' : 'chat.status.offline'
                  )}
                />
              </div>
              <div className='min-w-0 flex-1 space-y-1'>
                <div className='flex items-start justify-between gap-2'>
                  <div className='min-w-0 flex-1'>
                    <p className='text-foreground text-sm font-semibold'>
                      {t(conversation.nameKey)}
                    </p>
                    <p className='text-muted-foreground text-xs'>{t(conversation.titleKey)}</p>
                  </div>
                  {lastMessage && (
                    <span className='text-muted-foreground shrink-0 text-[0.65rem]'>
                      {lastMessage.timestamp}
                    </span>
                  )}
                </div>
                {lastMessage ? (
                  <p className='text-muted-foreground line-clamp-2 text-xs'>
                    {getMessageAuthor(lastMessage, t)}: {getMessageText(lastMessage, t)}
                  </p>
                ) : (
                  <p className='text-muted-foreground text-xs'>{t('chat.noMessages')}</p>
                )}
              </div>
              {conversation.unread > 0 && (
                <span className='bg-primary text-primary-foreground ml-2 inline-flex min-h-[1.5rem] min-w-[1.5rem] items-center justify-center rounded-full text-[0.7rem] font-semibold shadow-lg'>
                  {conversation.unread}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
