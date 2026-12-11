export const MAIL_FOLDERS = [
  { id: 'inbox', label: 'Входящие' },
  { id: 'snoozed', label: 'Отложено' },
  { id: 'sent', label: 'Отправлено' },
  { id: 'drafts', label: 'Черновики' },
  { id: 'archive', label: 'Архив' },
  { id: 'trash', label: 'Корзина' },
] as const;

export type MailFolder = (typeof MAIL_FOLDERS)[number]['id'];
export type RestorableFolder = Exclude<MailFolder, 'trash'>;
export type ComposerFolder = Extract<MailFolder, 'sent' | 'drafts'>;
export type MovableFolder = Extract<MailFolder, 'archive' | 'snoozed'>;
export type FolderCounts = Readonly<Record<MailFolder, number>>;

export function isMailFolder(value: unknown): value is MailFolder {
  return MAIL_FOLDERS.some((folder) => folder.id === value);
}

export function parseMailFolder(value: string | null): MailFolder {
  return isMailFolder(value) ? value : 'inbox';
}
