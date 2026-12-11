import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthOriginGuard } from './auth-origin.guard';
import { AuthService } from './auth.service';
import { CredentialsDto } from './credentials.dto';
import { SessionCookie } from './session-cookie';
import { SessionGuard, type SessionRequest } from './session.guard';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly cookie: SessionCookie,
  ) {}

  @Post('register')
  register(@Body() request: CredentialsDto) {
    return this.auth.register(request);
  }

  @Post('login')
  @UseGuards(AuthOriginGuard)
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  async login(
    @Body() credentials: CredentialsDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { profile, token, sessionLifetimeMs } =
      await this.auth.login(credentials);
    this.cookie.set(response, token, sessionLifetimeMs);
    return profile;
  }

  @Post('logout')
  @UseGuards(AuthOriginGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const token = this.cookie.read(request);
    if (token) await this.auth.logout(token);
    this.cookie.clear(response);
  }

  @Get('me')
  @UseGuards(SessionGuard)
  currentUser(@Req() request: SessionRequest) {
    return request.sessionUser;
  }
}
