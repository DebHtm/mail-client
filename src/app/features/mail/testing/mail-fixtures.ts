import type { Mail } from '../models/mail';
import type { Space } from '../models/space';

export const TEST_SPACE: Space = { id: 'work', name: 'Работа', color: 'purple' };

export function makeMail(changes: Partial<Mail> = {}): Mail {
  return {
    id: 'mail-1',
    folder: 'inbox',
    previousFolder: null,
    space: TEST_SPACE,
    isRead: true,
    needsReply: false,
    sender: {
      name: 'Анна',
      email: 'anna@example.com',
      initials: 'АК',
      avatarUrl: null,
      avatarTheme: 'purple',
    },
    recipient: 'me@example.com',
    subject: 'Встреча',
    preview: 'Обсудим проект',
    summary: '',
    body: ['Привет!', 'Когда удобно встретиться?'],
    quickReplies: [],
    createdAt: '2026-12-04T10:00:00Z',
    inReplyToId: null,
    ...changes,
  };
}
