import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { configureApp } from './config/configure-app';
import type { AppEnvironment } from './config/environment';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  configureApp(app);
  const config = app.get(ConfigService<AppEnvironment, true>);
  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  Logger.log(`Health check: http://localhost:${port}/health`, 'Bootstrap');
}
void bootstrap().catch((error: unknown) => {
  Logger.error(error, undefined, 'Bootstrap');
  process.exitCode = 1;
});
