import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { isEmail, isUUID } from 'class-validator';
import { PrismaService } from '../database/prisma.service';
import { Prisma } from '../generated/prisma/client';
import {
  archiveAttachments,
  newAttachments,
  type UploadedAttachment,
} from './email-attachments';
import type { ComposeEmailDto, MoveEmailDto } from './email.dto';

const attachmentData = {
  name: true,
  size: true,
  position: true,
  content: true,
} as const;
type AttachmentData = Prisma.EmailAttachmentGetPayload<{
  select: typeof attachmentData;
}>;
const emailDetails = {
  space: { select: { id: true, name: true, color: true } },
  attachments: {
    select: { id: true, name: true, size: true, position: true },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.EmailInclude;
type StoredEmail = Prisma.EmailGetPayload<{ include: typeof emailDetails }>;
type Mailbox = { id: string; email: string };

function toEmail(mail: StoredEmail) {
  const legacySelf = mail.senderName === 'Вы' && mail.senderInitials === 'ВЫ';
  return {
    id: mail.id,
    folder: mail.folder,
    previousFolder: mail.previousFolder,
    space: mail.space,
    isRead: mail.isRead,
    needsReply: mail.needsReply,
    sender: {
      name: legacySelf ? 'You' : mail.senderName,
      email: mail.senderEmail,
      initials: legacySelf ? 'YOU' : mail.senderInitials,
      avatarUrl: mail.senderAvatarUrl,
      avatarTheme: mail.senderAvatarTheme,
    },
    recipient: mail.recipient,
    subject: mail.subject,
    preview: mail.preview,
    summary: mail.summary,
    body: mail.body,
    links: mail.links,
    attachments: mail.attachments.map(({ id, name, size }) => ({
      id,
      name,
      size,
    })),
    scheduledAt: mail.scheduledAt,
    scheduleFailed: mail.scheduleFailed,
    quickReplies: mail.quickReplies,
    createdAt: mail.createdAt,
    inReplyToId: mail.inReplyToId,
  };
}

function textFields(recipient: string, subject: string, body: string) {
  return {
    recipient: recipient.trim(),
    subject: subject.trim(),
    body: body.replace(/\r\n/g, '\n').split('\n\n'),
    preview: Array.from(body.replace(/\s+/g, ' ').trim())
      .slice(0, 120)
      .join(''),
  };
}

function senderFields(mailbox: Mailbox) {
  return {
    ownerId: mailbox.id,
    senderName: 'You',
    senderEmail: mailbox.email,
    senderInitials: 'YOU',
    isRead: true,
  };
}

function inboxCopy(
  ownerId: string,
  senderEmail: string,
  {
    recipient,
    subject,
    body,
    preview,
    links,
  }: ReturnType<typeof textFields> & { links?: Prisma.InputJsonValue },
  attachments: AttachmentData[] = [],
): Prisma.EmailUncheckedCreateInput {
  return {
    recipient,
    subject,
    body,
    preview,
    links,
    ownerId,
    folder: 'inbox',
    senderName: senderEmail,
    senderEmail,
    senderInitials: senderEmail.slice(0, 2).toUpperCase(),
    isRead: false,
    spaceId: null,
    attachments: { create: attachments },
  };
}

function futureDate(value: string) {
  const date = new Date(value);
  if (
    !/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ||
    !(date.getTime() > Date.now())
  ) {
    throw new BadRequestException('Choose a future time with a time zone');
  }
  return date;
}

function messageLinks(
  links: NonNullable<ComposeEmailDto['links']>,
  body: string,
) {
  let previousEnd = 0;
  return [...links]
    .sort((a, b) => a.start - b.start)
    .map(({ start, end, url }) => {
      let address: URL;
      try {
        if (!/^https?:\/\/[^\s]+$/i.test(url)) throw new Error();
        address = new URL(url);
      } catch {
        throw new BadRequestException(
          'Only HTTP and HTTPS links are supported',
        );
      }
      if (
        start < previousEnd ||
        end <= start ||
        end > body.length ||
        !body.slice(start, end).trim()
      ) {
        throw new BadRequestException('Invalid link text range');
      }
      previousEnd = end;
      return { start, end, url: address.href };
    });
}

@Injectable()
export class EmailsService {
  private readonly logger = new Logger(EmailsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async list(ownerId: string) {
    const emails = await this.prisma.client.email.findMany({
      where: { ownerId },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      include: emailDetails,
    });
    return emails.map(toEmail);
  }

  async get(ownerId: string, id: string) {
    return toEmail(await this.find(ownerId, id));
  }

  async download(ownerId: string, id: string, attachmentId: string) {
    if (!isUUID(id) || !isUUID(attachmentId))
      throw new NotFoundException('Attachment not found');
    const attachment = await this.prisma.client.emailAttachment.findUnique({
      where: { id: attachmentId, emailId: id, email: { ownerId } },
      select: { name: true, content: true },
    });
    if (!attachment) throw new NotFoundException('Attachment not found');
    return attachment;
  }

  async downloadAttachments(ownerId: string, id: string): Promise<Uint8Array> {
    if (!isUUID(id)) throw new NotFoundException('Attachments not found');
    const attachments = await this.prisma.client.emailAttachment.findMany({
      where: { emailId: id, email: { ownerId } },
      select: { name: true, content: true },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
    });
    if (!attachments.length)
      throw new NotFoundException('Attachments not found');
    return archiveAttachments(attachments);
  }

  async compose(
    mailbox: Mailbox,
    request: ComposeEmailDto,
    files: readonly UploadedAttachment[],
  ) {
    if (request.attachmentIds?.length)
      throw new BadRequestException(
        'New letters cannot reuse saved attachments',
      );
    const fields = await this.composeFields(mailbox.id, request);
    const attachments = newAttachments(files, []);
    const recipientId =
      fields.folder === 'sent'
        ? await this.findRecipientId(fields.recipient)
        : null;
    const created = await this.saveWithInboxCopy(
      this.prisma.client.email.create({
        data: {
          ...senderFields(mailbox),
          ...fields,
          attachments: { create: attachments },
        },
        include: emailDetails,
      }),
      recipientId && !fields.scheduledAt
        ? inboxCopy(recipientId, mailbox.email, fields, attachments)
        : undefined,
    );
    return toEmail(created);
  }

  private async findRecipientId(
    mail: string,
    client: Prisma.TransactionClient = this.prisma.client,
  ) {
    const normalizedEmail = mail.toLocaleLowerCase().trim();
    const recipient = await client.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (!recipient) {
      throw new NotFoundException('Recipient user not found');
    }

    return recipient.id;
  }

  async editDraft(
    ownerId: string,
    id: string,
    request: ComposeEmailDto,
    files: readonly UploadedAttachment[],
  ) {
    const draft = await this.find(ownerId, id);
    if (draft.folder !== 'drafts')
      throw new ConflictException('Email is no longer a draft');
    const fields = await this.composeFields(ownerId, request);
    const retainedIds =
      request.attachmentIds ?? draft.attachments.map((file) => file.id);
    const retained = draft.attachments.filter((file) =>
      retainedIds.includes(file.id),
    );
    if (retained.length !== retainedIds.length)
      throw new NotFoundException('Attachment not found');
    const attachments = newAttachments(files, retained);
    const recipientId =
      fields.folder === 'sent'
        ? await this.findRecipientId(fields.recipient)
        : null;
    const deliver = recipientId && !fields.scheduledAt;
    const retainedContents =
      deliver && retained.length
        ? await this.prisma.client.emailAttachment.findMany({
            where: { emailId: id, id: { in: retainedIds } },
            select: attachmentData,
          })
        : [];
    return this.update(
      draft,
      {
        ...fields,
        ...(recipientId ? { createdAt: new Date() } : {}),
        draftRevision: { increment: 1 },
        attachments: {
          deleteMany: { id: { notIn: retainedIds } },
          create: attachments,
        },
      },
      deliver
        ? inboxCopy(recipientId, draft.senderEmail, fields, [
            ...retainedContents,
            ...attachments,
          ])
        : undefined,
      draft.draftRevision,
    );
  }

  async reschedule(ownerId: string, id: string, value: string) {
    const email = await this.find(ownerId, id);
    if (!email.scheduledAt || email.scheduleFailed) {
      throw new ConflictException('Email is not awaiting scheduled delivery');
    }
    const scheduledAt = futureDate(value);
    return this.update(email, { scheduledAt, nextAttemptAt: scheduledAt });
  }

  async cancelSchedule(ownerId: string, id: string) {
    const email = await this.find(ownerId, id);
    if (!email.scheduledAt)
      throw new ConflictException('Email is not scheduled');
    return this.update(email, {
      folder: 'drafts',
      scheduledAt: null,
      nextAttemptAt: null,
      scheduleFailed: false,
    });
  }

  async deliverDue() {
    const client = this.prisma.client;
    const due = await client.email.findMany({
      where: { nextAttemptAt: { lte: new Date() } },
      orderBy: [{ nextAttemptAt: 'asc' }, { id: 'asc' }],
      select: { id: true, nextAttemptAt: true },
      take: 10,
    });
    for (const where of due) {
      try {
        await client.$transaction(async (transaction) => {
          const email = await transaction.email.findUnique({
            where,
            include: { attachments: { select: attachmentData } },
          });
          if (!email) return;
          let recipientId: string;
          try {
            recipientId = await this.findRecipientId(
              email.recipient,
              transaction,
            );
          } catch (error) {
            if (!(error instanceof NotFoundException)) throw error;
            await transaction.email.updateMany({
              where,
              data: { nextAttemptAt: null, scheduleFailed: true },
            });
            return;
          }
          // Claim the due attempt and complete both mailboxes in the same transaction.
          const claimed = await transaction.email.updateMany({
            where,
            data: {
              scheduledAt: null,
              nextAttemptAt: null,
              createdAt: new Date(),
            },
          });
          if (!claimed.count) return;
          const { recipient, subject, body, preview, links } = email;
          const fields = {
            recipient,
            subject,
            body,
            preview,
            links: links as Prisma.InputJsonValue,
          };
          await transaction.email.create({
            data: inboxCopy(
              recipientId,
              email.senderEmail,
              fields,
              email.attachments,
            ),
          });
        });
      } catch {
        this.logger.warn(
          `Scheduled delivery failed for ${where.id}. Retrying.`,
        );
        await client.email.updateMany({
          where,
          data: { nextAttemptAt: new Date(Date.now() + 30_000) },
        });
      }
    }
  }

  async reply(mailbox: Mailbox, id: string, body: string) {
    const original = await this.find(mailbox.id, id);
    if (original.scheduledAt)
      throw new ConflictException('Email is awaiting scheduled delivery');
    if (!body.trim())
      throw new BadRequestException('Reply body must not be blank');
    const recipientId = await this.findRecipientId(original.senderEmail);
    const fields = textFields(
      original.senderEmail,
      `Re: ${original.subject}`,
      body.trim(),
    );
    const created = await this.saveWithInboxCopy(
      this.prisma.client.email.create({
        data: {
          ...senderFields(mailbox),
          ...fields,
          folder: 'sent',
          spaceId: original.spaceId,
          inReplyToId: original.id,
        },
        include: emailDetails,
      }),
      inboxCopy(recipientId, mailbox.email, fields),
    );
    return toEmail(created);
  }

  async assignSpace(ownerId: string, id: string, spaceId: string | null) {
    const email = await this.find(ownerId, id);
    await this.checkSpace(ownerId, spaceId);
    return this.update(email, { spaceId });
  }

  async markRead(ownerId: string, id: string) {
    const email = await this.find(ownerId, id);
    return email.isRead ? toEmail(email) : this.update(email, { isRead: true });
  }

  async move(ownerId: string, id: string, folder: MoveEmailDto['folder']) {
    const email = await this.find(ownerId, id);
    if (
      email.scheduledAt ||
      email.folder === 'trash' ||
      email.folder === folder
    ) {
      throw new ConflictException(
        'Email cannot be moved from its current folder',
      );
    }
    return this.update(email, { folder, previousFolder: null });
  }

  async trash(ownerId: string, id: string) {
    const email = await this.find(ownerId, id);
    if (email.scheduledAt || email.folder === 'trash')
      throw new ConflictException(
        'Email cannot be trashed from its current state',
      );
    return this.update(email, {
      folder: 'trash',
      previousFolder: email.folder,
    });
  }

  async restore(ownerId: string, id: string) {
    const email = await this.find(ownerId, id);
    if (email.folder !== 'trash')
      throw new ConflictException('Email is not in trash');
    return this.update(email, {
      folder: email.previousFolder ?? 'inbox',
      previousFolder: null,
    });
  }

  async delete(ownerId: string, id: string): Promise<void> {
    const email = await this.find(ownerId, id);
    if (email.folder !== 'trash')
      throw new ConflictException('Email can only be deleted from trash');
    const { count } = await this.prisma.client.email.deleteMany({
      where: { id, ownerId, folder: 'trash' },
    });
    if (!count) await this.changed(ownerId, id);
  }

  private async composeFields(ownerId: string, request: ComposeEmailDto) {
    const fields = textFields(request.recipient, request.subject, request.body);
    if (
      request.folder === 'sent' &&
      (!isEmail(fields.recipient) || !fields.subject || !request.body.trim())
    ) {
      throw new BadRequestException(
        'Sending requires an email address, subject and body',
      );
    }
    await this.checkSpace(ownerId, request.spaceId);
    if (request.scheduledAt && request.folder !== 'sent') {
      throw new BadRequestException('Only outgoing emails can be scheduled');
    }
    const scheduledAt =
      request.scheduledAt == null ? null : futureDate(request.scheduledAt);
    return {
      ...fields,
      links: messageLinks(request.links ?? [], fields.body.join('\n\n')),
      folder: request.folder,
      spaceId: request.spaceId,
      scheduledAt,
      nextAttemptAt: scheduledAt,
    };
  }

  private async checkSpace(ownerId: string, spaceId: string | null) {
    if (spaceId === null) return;
    const space = await this.prisma.client.space.findUnique({
      where: { id: spaceId, ownerId },
      select: { id: true },
    });
    if (!space) throw new NotFoundException('Space not found');
  }

  private async find(ownerId: string, id: string) {
    if (!isUUID(id)) throw new NotFoundException('Email not found');
    const email = await this.prisma.client.email.findUnique({
      where: { id, ownerId },
      include: emailDetails,
    });
    if (!email) throw new NotFoundException('Email not found');
    return email;
  }

  private async update(
    email: StoredEmail,
    data: Prisma.EmailUncheckedUpdateInput,
    copy?: Prisma.EmailUncheckedCreateInput,
    draftRevision?: number,
  ) {
    const { id, ownerId, folder } = email;
    try {
      return toEmail(
        await this.saveWithInboxCopy(
          this.prisma.client.email.update({
            where: {
              id,
              ownerId,
              folder,
              scheduledAt: email.scheduledAt,
              scheduleFailed: email.scheduleFailed,
              ...(draftRevision === undefined ? {} : { draftRevision }),
            },
            data,
            include: emailDetails,
          }),
          copy,
        ),
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return this.changed(ownerId, id);
      }
      throw error;
    }
  }

  private async saveWithInboxCopy<T>(
    outgoing: Prisma.PrismaPromise<T>,
    copy?: Prisma.EmailUncheckedCreateInput,
  ): Promise<T> {
    if (!copy) return outgoing;
    const [saved] = await this.prisma.client.$transaction([
      outgoing,
      this.prisma.client.email.create({ data: copy }),
    ]);
    return saved;
  }

  private async changed(ownerId: string, id: string): Promise<never> {
    await this.find(ownerId, id);
    throw new ConflictException('Email changed during the operation');
  }
}
