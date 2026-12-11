import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { EmailsService } from './emails.service';

@Injectable()
export class ScheduledDelivery implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ScheduledDelivery.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emails: EmailsService,
  ) {}

  onModuleInit() {
    if (!this.prisma.configured) return;
    this.timer = setInterval(() => void this.tick(), 1_000);
    this.timer.unref();
    void this.tick();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  private async tick() {
    if (this.running) return;
    this.running = true;
    try {
      await this.emails.deliverDue();
    } catch {
      this.logger.warn('Could not check for scheduled email. Retrying.');
    } finally {
      this.running = false;
    }
  }
}
