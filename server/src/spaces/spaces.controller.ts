import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthOriginGuard } from '../auth/auth-origin.guard';
import { SessionGuard, type SessionRequest } from '../auth/session.guard';
import { CreateSpaceDto } from './create-space.dto';
import { SpacesService } from './spaces.service';

@Controller('spaces')
@UseGuards(SessionGuard)
export class SpacesController {
  constructor(private readonly spaces: SpacesService) {}

  @Get()
  list(@Req() request: SessionRequest) {
    return this.spaces.list(request.sessionUser.id);
  }

  @Post()
  @UseGuards(AuthOriginGuard)
  create(@Req() request: SessionRequest, @Body() space: CreateSpaceDto) {
    return this.spaces.create(request.sessionUser.id, space);
  }
}
