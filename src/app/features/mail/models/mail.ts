export type MailFolder = 'inbox' | 'snoozed' | 'sent' | 'drafts' | 'archive' | 'trash';

export type MailColor = 'purple' | 'orange' | 'teal' | 'blue';

export interface MailSpace {
  id: string;
  label: string;
  color: MailColor;
}

export interface MailSender {
  name: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
  avatarTheme: MailColor;
}

export interface Mail {
  id: string;
  folder: MailFolder;
  previousFolder?: Exclude<MailFolder, 'trash'> | null;
  space: MailSpace | null;
  isRead: boolean;
  needsReply: boolean;
  sender: MailSender;
  recipient: string;
  subject: string;
  preview: string;
  summary: string;
  body: string[];
  quickReplies: string[];
  createdAt: string;
  inReplyToId?: string | null;
}

export interface Space {
  id: string | number;
  name: string;
  color: MailColor;
}
