import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggerModule } from 'nestjs-pino';
import configuration from 'src/config/configuration';
import { validateEnv } from 'src/config/env.validation';
import { DatabaseModule } from 'src/database/database.module';
import { MessagingModule } from 'src/messaging/messaging.module';
import { RealtimeModule } from 'src/modules/realtime/realtime.module';
import { SitesModule } from 'src/modules/sites/sites.module';
import { AlertsModule } from 'src/modules/alerts/alerts.module';
import { WorkerController } from './worker.controller';

/**
 * Slim module for the worker process. Loads config, DB, messaging and the
 * domain services required by the queue consumers - without the HTTP layer.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration], validate: validateEnv }),
    LoggerModule.forRoot({
      pinoHttp: { level: process.env.LOG_LEVEL ?? 'info' },
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    MessagingModule,
    RealtimeModule,
    SitesModule,
    AlertsModule,
  ],
  controllers: [WorkerController],
})
export class WorkerModule {}
