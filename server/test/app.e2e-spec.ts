import { Test, TestingModule } from '@nestjs/testing';
import { Body, Controller, Post, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IsString, MinLength } from 'class-validator';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { configureApp } from '../src/config/configure-app';
import { validateEnvironment } from '../src/config/environment';
import type { HealthResponse } from '../src/health/health.service';

// Test-only route verifies the global pipeline without adding a fake API to production.
class ValidationProbeDto {
  @IsString()
  @MinLength(2)
  message: string;
}

@Controller('_test/validation')
class ValidationProbeController {
  @Post()
  validate(@Body() body: ValidationProbeDto) {
    return {
      message: body.message,
      transformed: body instanceof ValidationProbeDto,
    };
  }
}

describe('HTTP application (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ValidationProbeController],
    })
      .overrideProvider(ConfigService)
      .useValue(
        new ConfigService({
          ...validateEnvironment({ NODE_ENV: 'test' }),
          DATABASE_URL: '',
        }),
      )
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/health (GET) returns server liveness', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);
    const body = response.body as HealthResponse;
    expect(body.status).toBe('ok');
    expect(body.service).toBe('mail-api');
    expect(typeof body.timestamp).toBe('string');
    expect(typeof body.uptime).toBe('number');
  });

  it('allows the configured frontend origin', () => {
    return request(app.getHttpServer())
      .options('/health')
      .set('Origin', 'http://localhost:4200')
      .set('Access-Control-Request-Method', 'GET')
      .expect(204)
      .expect('Access-Control-Allow-Origin', 'http://localhost:4200');
  });

  it('does not grant browser access to another origin', async () => {
    const response = await request(app.getHttpServer())
      .get('/health')
      .set('Origin', 'https://other.example')
      .expect(200);
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('validates and transforms a DTO for a write endpoint', () => {
    return request(app.getHttpServer())
      .post('/_test/validation')
      .send({ message: 'Hello' })
      .expect(201)
      .expect({ message: 'Hello', transformed: true });
  });

  it.each([{ message: 123 }, {}, { message: 'Hi', extra: 'unexpected' }])(
    'rejects invalid or extra body fields: %j',
    async (body) => {
      await request(app.getHttpServer())
        .post('/_test/validation')
        .send(body)
        .expect(400);
    },
  );

  afterEach(async () => {
    await app.close();
  });
});
