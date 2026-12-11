import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthOriginGuard } from '../auth/auth-origin.guard';
import { SessionGuard, type SessionRequest } from '../auth/session.guard';
import {
  AssignSpaceDto,
  ComposeEmailDto,
  MoveEmailDto,
  ReplyDto,
} from './email.dto';
import { EmailsService } from './emails.service';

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

  @Post()
  @UseGuards(AuthOriginGuard)
  compose(@Req() request: SessionRequest, @Body() body: ComposeEmailDto) {
    return this.emails.compose(request.sessionUser, body);
  }

  @Patch(':id/draft')
  @UseGuards(AuthOriginGuard)
  editDraft(
    @Req() request: SessionRequest,
    @Param('id') id: string,
    @Body() body: ComposeEmailDto,
  ) {
    return this.emails.editDraft(request.sessionUser.id, id, body);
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
