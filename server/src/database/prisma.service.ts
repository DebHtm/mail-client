import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import type { AppEnvironment } from '../config/environment';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly database?: PrismaClient;

  constructor(config: ConfigService<AppEnvironment, true>) {
    const connectionString = config.get('DATABASE_URL', { infer: true });
    if (connectionString) {
      this.database = new PrismaClient({
        adapter: new PrismaPg({ connectionString }),
      });
    }
  }

  get client(): PrismaClient {
    if (!this.database) {
      throw new Error('DATABASE_URL is required for database access');
    }
    return this.database;
  }

  get configured(): boolean {
    return this.database !== undefined;
  }

  async onModuleInit(): Promise<void> {
    await this.database?.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.database?.$disconnect();
  }
}
