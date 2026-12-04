import type { Mail, MailGroups } from '../models/mail';
import { MAIL_FOLDERS, type FolderCounts, type MailFolder } from '../models/mail-folder';

export function localDateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function countFolders(mails: readonly Mail[]): FolderCounts {
  const counts = Object.fromEntries(MAIL_FOLDERS.map((folder) => [folder.id, 0])) as Record<
    MailFolder,
    number
  >;
  for (const mail of mails) counts[mail.folder]++;
  return counts;
}

export function filterMails(
  mails: readonly Mail[],
  folder: MailFolder,
  spaceId: string | null,
  query: string,
): readonly Mail[] {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return mails
    .filter((mail) => mail.folder === folder && (spaceId === null || mail.space?.id === spaceId))
    .filter((mail) => {
      if (!terms.length) return true;
      const text = [
        mail.sender.name,
        mail.sender.email,
        mail.recipient,
        mail.subject,
        mail.preview,
        mail.summary,
        ...mail.body,
      ]
        .join(' ')
        .toLocaleLowerCase();
      return terms.every((term) => text.includes(term));
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function groupMails(mails: readonly Mail[], todayKey: string): MailGroups {
  const unread: Mail[] = [];
  const today: Mail[] = [];
  const earlier: Mail[] = [];
  for (const mail of mails) {
    if (!mail.isRead) unread.push(mail);
    else if (localDateKey(new Date(mail.createdAt)) === todayKey) today.push(mail);
    else earlier.push(mail);
  }
  return { unread, today, earlier };
}
