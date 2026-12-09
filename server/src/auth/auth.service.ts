import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { Prisma } from '../generated/prisma/client';
import type { CredentialsDto } from './credentials.dto';
import { hashPassword, verifyPassword } from './password-hash';

const sessionLifetimeMs = 24 * 60 * 60 * 1000;
const profileFields = {
  id: true,
  email: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register({ email, password }: CredentialsDto) {
    const passwordHash = await hashPassword(password);
    try {
      return await this.prisma.client.user.create({
        data: { email, passwordHash },
        select: profileFields,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Unable to register with this email');
      }
      throw error;
    }
  }

  async login({ email, password }: CredentialsDto) {
    const user = await this.prisma.client.user.findUnique({
      where: { email },
      select: { ...profileFields, passwordHash: true },
    });
    if (!(await verifyPassword(password, user?.passwordHash)) || !user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + sessionLifetimeMs);
    await this.prisma.client.session.create({
      data: { tokenHash: hashSessionToken(token), userId: user.id, expiresAt },
    });
    return {
      profile: { id: user.id, email: user.email, createdAt: user.createdAt },
      token,
      sessionLifetimeMs,
    };
  }

  async logout(token: string): Promise<void> {
    await this.prisma.client.session.deleteMany({
      where: { tokenHash: hashSessionToken(token) },
    });
  }

  async currentUser(token: string | undefined) {
    if (!token) throw new UnauthorizedException();

    const session = await this.prisma.client.session.findUnique({
      where: {
        tokenHash: hashSessionToken(token),
        expiresAt: { gt: new Date() },
      },
      select: { user: { select: profileFields } },
    });
    if (!session) throw new UnauthorizedException();
    return session.user;
  }
}
