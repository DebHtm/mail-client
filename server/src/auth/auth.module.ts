import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AuthController } from './auth.controller';
import { AuthOriginGuard } from './auth-origin.guard';
import { AuthService } from './auth.service';
import { SessionCookie } from './session-cookie';
import { SessionGuard } from './session.guard';

@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [AuthService, AuthOriginGuard, SessionCookie, SessionGuard],
  exports: [AuthService, SessionCookie, AuthOriginGuard, SessionGuard],
})
export class AuthModule {}
