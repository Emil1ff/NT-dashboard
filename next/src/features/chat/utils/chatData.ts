import type { Conversation } from './chatTypes';

export const initialConversations: Conversation[] = [
  {
    id: 'billing-issue',
    contactName: 'Alex',
    nameKey: 'chat.mock.billing.name',
    titleKey: 'chat.mock.billing.title',
    status: 'online',
    unread: 2,
    initials: 'AS',
    messages: [
      {
        id: 'billing-1',
        sender: 'contact',
        author: 'Alex',
        textKey: 'chat.mock.billing.message1',
        timestamp: '10:02'
      },
      {
        id: 'billing-2',
        sender: 'user',
        authorKey: 'chat.you',
        textKey: 'chat.mock.billing.message2',
        timestamp: '10:05'
      },
      {
        id: 'billing-3',
        sender: 'contact',
        author: 'Alex',
        textKey: 'chat.mock.billing.message3',
        timestamp: '10:08'
      }
    ],
    quickReplyKeys: [
      'chat.mock.billing.quickReply1',
      'chat.mock.billing.quickReply2',
      'chat.mock.billing.quickReply3'
    ],
    autoReplyKeys: [
      'chat.mock.billing.autoReply1',
      'chat.mock.billing.autoReply2',
      'chat.mock.billing.autoReply3'
    ]
  },
  {
    id: 'api-integration',
    contactName: 'Priya',
    nameKey: 'chat.mock.api.name',
    titleKey: 'chat.mock.api.title',
    status: 'online',
    unread: 0,
    initials: 'PE',
    messages: [
      {
        id: 'api-1',
        sender: 'user',
        authorKey: 'chat.you',
        textKey: 'chat.mock.api.message1',
        timestamp: '09:15'
      },
      {
        id: 'api-2',
        sender: 'contact',
        author: 'Priya',
        textKey: 'chat.mock.api.message2',
        timestamp: '09:18'
      },
      {
        id: 'api-3',
        sender: 'user',
        authorKey: 'chat.you',
        textKey: 'chat.mock.api.message3',
        timestamp: '09:22'
      },
      {
        id: 'api-4',
        sender: 'contact',
        author: 'Priya',
        textKey: 'chat.mock.api.message4',
        timestamp: '09:25'
      }
    ],
    quickReplyKeys: [
      'chat.mock.api.quickReply1',
      'chat.mock.api.quickReply2',
      'chat.mock.api.quickReply3'
    ],
    autoReplyKeys: [
      'chat.mock.api.autoReply1',
      'chat.mock.api.autoReply2',
      'chat.mock.api.autoReply3'
    ]
  },
  {
    id: 'account-access',
    contactName: 'Jordan',
    nameKey: 'chat.mock.access.name',
    titleKey: 'chat.mock.access.title',
    status: 'offline',
    unread: 1,
    initials: 'JS',
    messages: [
      {
        id: 'access-1',
        sender: 'contact',
        author: 'Jordan',
        textKey: 'chat.mock.access.message1',
        timestamp: '',
        timestampKey: 'chat.yesterday'
      },
      {
        id: 'access-2',
        sender: 'user',
        authorKey: 'chat.you',
        textKey: 'chat.mock.access.message2',
        timestamp: '',
        timestampKey: 'chat.yesterday'
      }
    ],
    quickReplyKeys: [
      'chat.mock.access.quickReply1',
      'chat.mock.access.quickReply2',
      'chat.mock.access.quickReply3'
    ],
    autoReplyKeys: [
      'chat.mock.access.autoReply1',
      'chat.mock.access.autoReply2',
      'chat.mock.access.autoReply3'
    ]
  }
];
