import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { SessionCookie } from './session-cookie';

export interface SessionRequest extends Request {
  sessionUser: Awaited<ReturnType<AuthService['currentUser']>>;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly cookie: SessionCookie,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    http.getResponse<Response>().setHeader('Cache-Control', 'no-store');
    const request = http.getRequest<SessionRequest>();
    request.sessionUser = await this.auth.currentUser(
      this.cookie.read(request),
    );
    return true;
  }
}
