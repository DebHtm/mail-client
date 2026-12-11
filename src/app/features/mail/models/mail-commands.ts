import type { Mail, NewMail } from './mail';
import type { ComposerFolder } from './mail-folder';
import type { MailLink } from './mail-content';

// Data owned by the editor; this is deliberately smaller than a persisted Mail.
export interface ComposeMailRequest {
  readonly recipient: string;
  readonly subject: string;
  readonly body: string;
  readonly spaceId: string;
  readonly folder: ComposerFolder;
  readonly links?: readonly MailLink[];
  readonly attachmentIds?: readonly string[];
  readonly files?: readonly File[];
  readonly scheduledAt?: string;
}

export interface ReplyRequest {
  readonly mailId: string;
  readonly body: string;
}

export interface ReplyReceipt extends ReplyRequest {
  readonly savedMailId: string;
}

export type DraftChanges = Pick<
  NewMail,
  'recipient' | 'subject' | 'body' | 'space' | 'preview' | 'summary' | 'quickReplies'
> & {
  readonly folder: ComposerFolder;
  readonly createdAt?: string;
};

export type MailChanges =
  Partial<Pick<Mail, 'folder' | 'previousFolder' | 'space' | 'isRead'>> | DraftChanges;

export type SaveResult<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: string };
