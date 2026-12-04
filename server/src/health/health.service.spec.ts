import { Test } from '@nestjs/testing';
import { HealthService } from './health.service';

describe('HealthService', () => {
  it('returns a JSON-friendly process status', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [HealthService],
    }).compile();
    const result = moduleRef.get(HealthService).getStatus();
    expect(result.status).toBe('ok');
    expect(result.service).toBe('mail-api');
    expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
    expect(result.uptime).toBeGreaterThanOrEqual(0);
    await moduleRef.close();
  });
});
