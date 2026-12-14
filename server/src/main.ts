import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { resolve } from 'node:path';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { configureApp } from './config/configure-app';
import type { AppEnvironment } from './config/environment';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();
  configureApp(app);
  const config = app.get(ConfigService<AppEnvironment, true>);
  if (config.get('NODE_ENV', { infer: true }) === 'production') {
    const browser = resolve(__dirname, '../../dist/mail-client/browser');
    app.setGlobalPrefix('api', { exclude: ['health'] });
    app.useStaticAssets(browser, { index: false });
    app.use((request: Request, response: Response, next: NextFunction) => {
      if (
        !['GET', 'HEAD'].includes(request.method) ||
        /^\/(?:api|health)(?:\/|$)/i.test(request.path) ||
        !request.accepts('html')
      ) {
        return next();
      }

      response.sendFile('index.html', { root: browser, cacheControl: false }, (error) => {
        if (error) next(error);
      });
    });
  }
  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  Logger.log(`Health check: http://localhost:${port}/health`, 'Bootstrap');
}
void bootstrap().catch((error: unknown) => {
  Logger.error(error, undefined, 'Bootstrap');
  process.exitCode = 1;
});
