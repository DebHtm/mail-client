import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isEmail, isUUID } from 'class-validator';
import { PrismaService } from '../database/prisma.service';
import { Prisma } from '../generated/prisma/client';
import type { ComposeEmailDto, MoveEmailDto } from './email.dto';

const emailDetails = {
  space: { select: { id: true, name: true, color: true } },
} as const;
type StoredEmail = Prisma.EmailGetPayload<{ include: typeof emailDetails }>;
type Mailbox = { id: string; email: string };

function toEmail(mail: StoredEmail) {
  return {
    id: mail.id,
    folder: mail.folder,
    previousFolder: mail.previousFolder,
    space: mail.space,
    isRead: mail.isRead,
    needsReply: mail.needsReply,
    sender: {
      name: mail.senderName,
      email: mail.senderEmail,
      initials: mail.senderInitials,
      avatarUrl: mail.senderAvatarUrl,
      avatarTheme: mail.senderAvatarTheme,
    },
    recipient: mail.recipient,
    subject: mail.subject,
    preview: mail.preview,
    summary: mail.summary,
    body: mail.body,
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
    senderName: 'Вы',
    senderEmail: mailbox.email,
    senderInitials: 'ВЫ',
    isRead: true,
  };
}

@Injectable()
export class EmailsService {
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

  async compose(mailbox: Mailbox, request: ComposeEmailDto) {
    const fields = await this.composeFields(mailbox.id, request);
    const recipientUser =
      fields.folder === 'sent'
        ? await this.findRecipientByEmail(fields.recipient)
        : null;
    const created = await this.prisma.client.email.create({
      data: { ...senderFields(mailbox), ...fields },
      include: emailDetails,
    });

    if (recipientUser) {
      await this.prisma.client.email.create({
        data: {
          ...fields,
          ownerId: recipientUser.id,
          folder: 'inbox',
          senderName: mailbox.email,
          senderEmail: mailbox.email,
          senderInitials: mailbox.email.slice(0, 2).toUpperCase(),
          isRead: false,
          spaceId: null,
        },
      });
    }

    return toEmail(created);
  }

  private async findRecipientByEmail(mail: string) {
    const normalizedEmail = mail.toLocaleLowerCase().trim();
    const recipient = await this.prisma.client.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, email: true },
    });

    if (!recipient) {
      throw new NotFoundException('Recipient user not found');
    }

    return recipient;
  }

  async editDraft(ownerId: string, id: string, request: ComposeEmailDto) {
    const draft = await this.find(ownerId, id);
    if (draft.folder !== 'drafts')
      throw new ConflictException('Email is no longer a draft');
    const fields = await this.composeFields(ownerId, request);
    const recipientUser =
      fields.folder === 'sent'
        ? await this.findRecipientByEmail(fields.recipient)
        : null;
    const created = await this.update(draft, {
      ...fields,
      ...(request.folder === 'sent' ? { createdAt: new Date() } : {}),
    });
    if (recipientUser) {
      await this.prisma.client.email.create({
        data: {
          ...fields,
          ownerId: recipientUser.id,
          folder: 'inbox',
          senderName: draft.senderEmail,
          senderEmail: draft.senderEmail,
          senderInitials: draft.senderEmail.slice(0, 2).toUpperCase(),
          isRead: false,
          spaceId: null,
        },
      });
    }
    return created;
  }

  async reply(mailbox: Mailbox, id: string, body: string) {
    const original = await this.find(mailbox.id, id);
    if (!body.trim())
      throw new BadRequestException('Reply body must not be blank');
    const recipientUser = await this.findRecipientByEmail(original.senderEmail);
    const fields = textFields(
      original.senderEmail,
      `Ответ на: ${original.subject}`,
      body.trim(),
    );
    const created = await this.prisma.client.email.create({
      data: {
        ...senderFields(mailbox),
        ...fields,
        folder: 'sent',
        spaceId: original.spaceId,
        inReplyToId: original.id,
      },
      include: emailDetails,
    });

    if (recipientUser) {
      await this.prisma.client.email.create({
        data: {
          ...fields,
          ownerId: recipientUser.id,
          folder: 'inbox',
          senderName: mailbox.email,
          senderEmail: mailbox.email,
          senderInitials: mailbox.email.slice(0, 2).toUpperCase(),
          isRead: false,
          spaceId: null,
        },
      });
    }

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
    if (email.folder === 'trash' || email.folder === folder) {
      throw new ConflictException(
        'Email cannot be moved from its current folder',
      );
    }
    return this.update(email, { folder, previousFolder: null });
  }

  async trash(ownerId: string, id: string) {
    const email = await this.find(ownerId, id);
    if (email.folder === 'trash')
      throw new ConflictException('Email is already in trash');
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
    return { ...fields, folder: request.folder, spaceId: request.spaceId };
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
  ) {
    const { id, ownerId, folder } = email;
    try {
      return toEmail(
        await this.prisma.client.email.update({
          where: { id, ownerId, folder },
          data,
          include: emailDetails,
        }),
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

  private async changed(ownerId: string, id: string): Promise<never> {
    await this.find(ownerId, id);
    throw new ConflictException('Email changed during the operation');
  }
}
