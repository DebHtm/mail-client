import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import type { AppEnvironment } from '../config/environment';

@Injectable()
export class SessionCookie {
  private readonly name: string;
  private readonly options: CookieOptions;

  constructor(config: ConfigService<AppEnvironment, true>) {
    const secure = config.get('NODE_ENV', { infer: true }) === 'production';
    this.name = secure ? '__Host-mail_session' : 'mail_session';
    this.options = { httpOnly: true, secure, sameSite: 'strict', path: '/' };
  }

  read(request: Request): string | undefined {
    const prefix = `${this.name}=`;
    const token = request.headers.cookie
      ?.split(';')
      .map((cookie) => cookie.trim())
      .find((cookie) => cookie.startsWith(prefix))
      ?.slice(prefix.length);

    return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : undefined;
  }

  set(response: Response, token: string, maxAge: number): void {
    response.cookie(this.name, token, { ...this.options, maxAge });
  }

  clear(response: Response): void {
    response.clearCookie(this.name, this.options);
  }
}
