import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientProxyFactory, RmqOptions, Transport } from '@nestjs/microservices';
import { AppConfig } from 'src/config/configuration';
import { RABBITMQ_CLIENT } from './messaging.constants';
import { MessagingService } from './messaging.service';

/**
 * Global messaging module. Provides a RabbitMQ client used by producers
 * (e.g. telemetry ingest, alert engine) to publish work to durable queues
 * that are consumed by the dedicated worker process (worker.ts).
 *
 * This decouples request latency from heavy processing, providing traffic
 * stability and back-pressure via prefetch + durable queues.
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: RABBITMQ_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const mq = config.get('rabbitmq', { infer: true });
        const options: RmqOptions = {
          transport: Transport.RMQ,
          options: {
            urls: [mq.url],
            queue: mq.telemetryQueue,
            queueOptions: { durable: true },
            noAck: false,
            prefetchCount: mq.prefetch,
          },
        };
        return ClientProxyFactory.create(options);
      },
    },
    MessagingService,
  ],
  exports: [RABBITMQ_CLIENT, MessagingService],
})
export class MessagingModule {}
