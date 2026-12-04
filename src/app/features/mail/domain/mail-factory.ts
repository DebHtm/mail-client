import type { Mail, MailSender, NewMail } from '../models/mail';
import type { ComposeMailRequest, DraftChanges, ReplyRequest } from '../models/mail-commands';
import type { Space } from '../models/space';

export function splitParagraphs(body: string): string[] {
  return body.replace(/\r\n/g, '\n').split('\n\n');
}

function editorFields(
  values: ComposeMailRequest,
  spaces: readonly Space[],
  previousSpace: Space | null = null,
) {
  return {
    recipient: values.recipient.trim(),
    subject: values.subject.trim(),
    body: splitParagraphs(values.body),
    space:
      spaces.find((space) => space.id === values.spaceId) ??
      (previousSpace?.id === values.spaceId ? previousSpace : null),
    preview: values.body.replace(/\s+/g, ' ').trim().slice(0, 120),
    summary: '',
    quickReplies: [],
  };
}

export function createMail(
  values: ComposeMailRequest,
  spaces: readonly Space[],
  sender: MailSender,
  now: Date,
): NewMail {
  return {
    ...editorFields(values, spaces),
    folder: values.folder,
    sender,
    isRead: true,
    needsReply: false,
    createdAt: now.toISOString(),
  };
}

export function updateDraft(
  values: ComposeMailRequest,
  spaces: readonly Space[],
  now: Date,
  previousSpace: Space | null = null,
): DraftChanges {
  return {
    ...editorFields(values, spaces, previousSpace),
    folder: values.folder,
    ...(values.folder === 'sent' ? { createdAt: now.toISOString() } : {}),
  };
}

export function createReply(
  original: Mail,
  request: ReplyRequest,
  sender: MailSender,
  now: Date,
): NewMail {
  const body = request.body.trim();
  return {
    recipient: original.sender.email,
    subject: `Ответ на: ${original.subject}`,
    body: splitParagraphs(body),
    folder: 'sent',
    space: original.space,
    inReplyToId: original.id,
    sender,
    isRead: true,
    needsReply: false,
    preview: body.replace(/\s+/g, ' ').slice(0, 120),
    summary: '',
    quickReplies: [],
    createdAt: now.toISOString(),
  };
}
