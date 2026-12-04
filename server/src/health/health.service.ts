import { Injectable } from '@nestjs/common';

export interface HealthResponse {
  status: 'ok';
  service: 'mail-api';
  timestamp: string;
  uptime: number;
}

@Injectable()
export class HealthService {
  getStatus(): HealthResponse {
    // Liveness only. Database availability will be checked when a database exists.
    return {
      status: 'ok',
      service: 'mail-api',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
    };
  }
}
