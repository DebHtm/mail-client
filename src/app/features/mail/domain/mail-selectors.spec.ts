import { filterMails, groupMails, countFolders, localDateKey } from './mail-selectors';
import { makeMail } from '../testing/mail-fixtures';

describe('Mail selection', () => {
  const mails = [
    makeMail({ id: 'a', subject: 'Review', createdAt: '2026-12-03T10:00:00Z' }),
    makeMail({ id: 'b', folder: 'archive' }),
    makeMail({ id: 'c', space: null, subject: 'Budget', body: ['Payment details'] }),
  ];

  it('combines folder, space and case-insensitive search without mutating the source', () => {
    expect(
      filterMails(mails, 'inbox', 'work', '  ANNA@EXAMPLE.COM  review ').map((mail) => mail.id),
    ).toEqual(['a']);
    expect(filterMails(mails, 'inbox', null, 'payment').map((mail) => mail.id)).toEqual(['c']);
    expect(filterMails(mails, 'inbox', null, '   ').map((mail) => mail.id)).toEqual(['c', 'a']);
    expect(filterMails(mails, 'archive', null, 'missing')).toEqual([]);
    expect(mails.map((mail) => mail.id)).toEqual(['a', 'b', 'c']);
  });

  it('counts all folders independently of filters', () => {
    expect(countFolders(mails)).toEqual({
      inbox: 2,
      archive: 1,
      snoozed: 0,
      sent: 0,
      drafts: 0,
      trash: 0,
    });
  });

  it('places each letter in exactly one group using local calendar dates', () => {
    const now = new Date(2026, 11, 4, 12);
    const groups = groupMails(
      [
        makeMail({ id: 'unread', isRead: false, createdAt: new Date(2026, 11, 3).toISOString() }),
        makeMail({ id: 'today', createdAt: now.toISOString() }),
        makeMail({ id: 'earlier', createdAt: new Date(2026, 11, 3, 23).toISOString() }),
      ],
      localDateKey(now),
    );
    expect(groups.unread.map((mail) => mail.id)).toEqual(['unread']);
    expect(groups.today.map((mail) => mail.id)).toEqual(['today']);
    expect(groups.earlier.map((mail) => mail.id)).toEqual(['earlier']);
  });
});
