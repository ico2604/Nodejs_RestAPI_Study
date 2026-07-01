import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import helmet from 'helmet';
import compression = require('compression');
import { json } from 'express';
import { AppModule } from './app.module';
import { Logger as NestLogger } from '@nestjs/common';
import { AppConfig } from './config/configuration';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
  app.useLogger(app.get(Logger));

  const config = app.get(ConfigService<AppConfig, true>);
  const appCfg = config.get('app', { infer: true });

  // Security hardening.
  app.use(helmet());
  app.use(compression());
  // Capture raw body for HMAC verification on telemetry ingest.
  app.use(json({ limit: '1mb', verify: (req: any, _res, buf) => (req.rawBody = buf) }));

  app.setGlobalPrefix(appCfg.globalPrefix);
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: appCfg.apiVersion });

  app.enableCors({
    origin: appCfg.corsOrigins.includes('*') ? true : appCfg.corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.enableShutdownHooks();

  // Swagger / OpenAPI.
  const swaggerConfig = new DocumentBuilder()
    .setTitle('SAFETY NOVA API')
    .setDescription('LINSOL Smart Integrated Safety Platform - REST API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(`${appCfg.globalPrefix}/docs`, app, document);

  await app.listen(appCfg.port, '0.0.0.0');
  new NestLogger('Bootstrap').log(`SAFETY NOVA API listening on :${appCfg.port} (env=${appCfg.env})`);
}

bootstrap();
