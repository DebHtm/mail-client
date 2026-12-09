import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppEnvironment } from './environment';

// Used by both bootstrap and integration tests so their HTTP setup stays identical.
export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService<AppEnvironment, true>);
  app.enableCors({
    origin: [config.get('CORS_ORIGIN', { infer: true })],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
}
