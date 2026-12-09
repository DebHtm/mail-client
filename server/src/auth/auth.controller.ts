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
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import type { AppEnvironment } from '../config/environment';
import { AuthOriginGuard } from './auth-origin.guard';
import { AuthService } from './auth.service';
import { CredentialsDto } from './credentials.dto';

@Controller('auth')
export class AuthController {
  private readonly sessionCookieName: string;
  private readonly sessionCookieOptions: CookieOptions;

  constructor(
    private readonly auth: AuthService,
    config: ConfigService<AppEnvironment, true>,
  ) {
    const secure = config.get('NODE_ENV', { infer: true }) === 'production';
    this.sessionCookieName = secure ? '__Host-mail_session' : 'mail_session';
    this.sessionCookieOptions = {
      httpOnly: true,
      secure,
      sameSite: 'strict',
      path: '/',
    };
  }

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
    response.cookie(this.sessionCookieName, token, {
      ...this.sessionCookieOptions,
      maxAge: sessionLifetimeMs,
    });
    return profile;
  }

  @Post('logout')
  @UseGuards(AuthOriginGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const token = this.readSessionToken(request);
    if (token) await this.auth.logout(token);
    response.clearCookie(this.sessionCookieName, this.sessionCookieOptions);
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  currentUser(@Req() request: Request) {
    return this.auth.currentUser(this.readSessionToken(request));
  }

  private readSessionToken(request: Request): string | undefined {
    const prefix = `${this.sessionCookieName}=`;
    const token = request.headers.cookie
      ?.split(';')
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(prefix))
      ?.slice(prefix.length);

    return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : undefined;
  }
}
