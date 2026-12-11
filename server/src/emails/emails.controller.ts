import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  Res,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { AuthOriginGuard } from '../auth/auth-origin.guard';
import { SessionGuard, type SessionRequest } from '../auth/session.guard';
import {
  AssignSpaceDto,
  ComposeEmailDto,
  MoveEmailDto,
  ReplyDto,
  ScheduleEmailDto,
} from './email.dto';
import {
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_SIZE,
  type UploadedAttachment,
} from './email-attachments';
import { EmailsService } from './emails.service';

const ComposeFiles = FilesInterceptor('files', MAX_ATTACHMENTS, {
  limits: { fileSize: MAX_ATTACHMENT_SIZE + 1, fields: 1 },
});
const composeValidation = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});

async function composeBody(body: unknown, multipart: boolean) {
  if (multipart) {
    const message = (body as { message?: unknown } | null)?.message;
    if (typeof message !== 'string')
      throw new BadRequestException('Missing email data');
    try {
      body = JSON.parse(message) as unknown;
    } catch {
      throw new BadRequestException('Invalid email data');
    }
  }
  return (await composeValidation.transform(body, {
    type: 'body',
    metatype: ComposeEmailDto,
  })) as ComposeEmailDto;
}

@Controller('emails')
@UseGuards(SessionGuard)
export class EmailsController {
  constructor(private readonly emails: EmailsService) {}

  @Get()
  list(@Req() request: SessionRequest) {
    return this.emails.list(request.sessionUser.id);
  }

  @Get(':id')
  get(@Req() request: SessionRequest, @Param('id') id: string) {
    return this.emails.get(request.sessionUser.id, id);
  }

  @Get(':id/attachments/:attachmentId')
  async download(
    @Req() request: SessionRequest,
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const attachment = await this.emails.download(
      request.sessionUser.id,
      id,
      attachmentId,
    );
    response.attachment(attachment.name);
    response.type('application/octet-stream');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(attachment.content);
  }

  @Get(':id/attachments')
  async downloadAttachments(
    @Req() request: SessionRequest,
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const archive = await this.emails.downloadAttachments(
      request.sessionUser.id,
      id,
    );
    response.attachment('attachments.zip');
    response.type('application/zip');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(archive);
  }

  @Post()
  @UseGuards(AuthOriginGuard)
  @UseInterceptors(ComposeFiles)
  async compose(
    @Req() request: SessionRequest,
    @Body() body: unknown,
    @UploadedFiles() files: UploadedAttachment[] = [],
  ) {
    const values = await composeBody(
      body,
      Boolean(request.is('multipart/form-data')),
    );
    return this.emails.compose(request.sessionUser, values, files);
  }

  @Patch(':id/draft')
  @UseGuards(AuthOriginGuard)
  @UseInterceptors(ComposeFiles)
  async editDraft(
    @Req() request: SessionRequest,
    @Param('id') id: string,
    @Body() body: unknown,
    @UploadedFiles() files: UploadedAttachment[] = [],
  ) {
    const values = await composeBody(
      body,
      Boolean(request.is('multipart/form-data')),
    );
    return this.emails.editDraft(request.sessionUser.id, id, values, files);
  }

  @Patch(':id/schedule')
  @UseGuards(AuthOriginGuard)
  reschedule(
    @Req() request: SessionRequest,
    @Param('id') id: string,
    @Body() body: ScheduleEmailDto,
  ) {
    return this.emails.reschedule(request.sessionUser.id, id, body.scheduledAt);
  }

  @Delete(':id/schedule')
  @UseGuards(AuthOriginGuard)
  cancelSchedule(@Req() request: SessionRequest, @Param('id') id: string) {
    return this.emails.cancelSchedule(request.sessionUser.id, id);
  }

  @Post(':id/replies')
  @UseGuards(AuthOriginGuard)
  reply(
    @Req() request: SessionRequest,
    @Param('id') id: string,
    @Body() body: ReplyDto,
  ) {
    return this.emails.reply(request.sessionUser, id, body.body);
  }

  @Patch(':id/space')
  @UseGuards(AuthOriginGuard)
  space(
    @Req() request: SessionRequest,
    @Param('id') id: string,
    @Body() body: AssignSpaceDto,
  ) {
    return this.emails.assignSpace(request.sessionUser.id, id, body.spaceId);
  }

  @Patch(':id/read')
  @UseGuards(AuthOriginGuard)
  read(@Req() request: SessionRequest, @Param('id') id: string) {
    return this.emails.markRead(request.sessionUser.id, id);
  }

  @Patch(':id/folder')
  @UseGuards(AuthOriginGuard)
  move(
    @Req() request: SessionRequest,
    @Param('id') id: string,
    @Body() body: MoveEmailDto,
  ) {
    return this.emails.move(request.sessionUser.id, id, body.folder);
  }

  @Patch(':id/trash')
  @UseGuards(AuthOriginGuard)
  trash(@Req() request: SessionRequest, @Param('id') id: string) {
    return this.emails.trash(request.sessionUser.id, id);
  }

  @Patch(':id/restore')
  @UseGuards(AuthOriginGuard)
  restore(@Req() request: SessionRequest, @Param('id') id: string) {
    return this.emails.restore(request.sessionUser.id, id);
  }

  @Delete(':id')
  @UseGuards(AuthOriginGuard)
  @HttpCode(204)
  delete(@Req() request: SessionRequest, @Param('id') id: string) {
    return this.emails.delete(request.sessionUser.id, id);
  }
}
