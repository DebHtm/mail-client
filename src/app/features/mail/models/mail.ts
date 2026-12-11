import type { MailFolder, RestorableFolder } from './mail-folder';
import type { MailAttachment, MailLink } from './mail-content';
import type { MailColor, Space } from './space';

export interface MailSender {
  readonly name: string;
  readonly email: string;
  readonly initials: string;
  readonly avatarUrl: string | null;
  readonly avatarTheme: MailColor;
}

export interface Mail {
  readonly id: string;
  readonly folder: MailFolder;
  readonly previousFolder?: RestorableFolder | null;
  readonly space: Space | null;
  readonly isRead: boolean;
  readonly needsReply: boolean;
  readonly sender: MailSender;
  readonly recipient: string;
  readonly subject: string;
  readonly preview: string;
  readonly summary: string;
  readonly body: readonly string[];
  readonly links?: readonly MailLink[];
  readonly attachments?: readonly MailAttachment[];
  readonly scheduledAt?: string | null;
  readonly scheduleFailed?: boolean;
  readonly quickReplies: readonly string[];
  readonly createdAt: string;
  readonly inReplyToId?: string | null;
}

export type NewMail = Omit<Mail, 'id'>;

export interface MailGroups {
  readonly unread: readonly Mail[];
  readonly today: readonly Mail[];
  readonly earlier: readonly Mail[];
}
