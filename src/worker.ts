import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger } from 'nestjs-pino';
import { Logger as NestLogger } from '@nestjs/common';
import { WorkerModule } from './worker/worker.module';

/**
 * Dedicated worker process. Consumes RabbitMQ queues (telemetry.ingested /
 * alert.dispatch) so heavy processing runs off the HTTP request path,
 * providing horizontal scalability and traffic stability.
 *
 * Run with `npm run worker:prod` (or `worker:dev` in watch mode).
 */
async function bootstrap() {
  const url = process.env.RABBITMQ_URL ?? 'amqp://localhost:5672';
  const queue = process.env.RABBITMQ_TELEMETRY_QUEUE ?? 'telemetry.ingest';
  const prefetch = parseInt(process.env.RABBITMQ_PREFETCH ?? '20', 10);

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(WorkerModule, {
    transport: Transport.RMQ,
    options: {
      urls: [url],
      queue,
      queueOptions: { durable: true },
      noAck: false,
      prefetchCount: prefetch,
    },
    bufferLogs: true,
  });
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  await app.listen();
  new NestLogger('Worker').log(`SAFETY NOVA worker consuming queue "${queue}"`);
}

bootstrap();
