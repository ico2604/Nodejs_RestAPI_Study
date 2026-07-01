import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

import { RABBITMQ_CLIENT, MessagePatterns } from './messaging.constants';

/**
 * Thin producer wrapper around the RabbitMQ client. `emit` is fire-and-forget
 * (event based) which is what we want for high-throughput ingest + alerts.
 * Failures are logged but never block the HTTP request path.
 */
@Injectable()
export class MessagingService implements OnModuleInit {
  private readonly logger = new Logger(MessagingService.name);

  constructor(@Inject(RABBITMQ_CLIENT) private readonly client: ClientProxy) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.client.connect();
      this.logger.log('Connected to RabbitMQ');
    } catch (err) {
      this.logger.warn(`RabbitMQ not reachable at startup: ${(err as Error).message}`);
    }
  }

  emitTelemetryIngested(payload: unknown): void {
    this.safeEmit(MessagePatterns.TELEMETRY_INGESTED, payload);
  }

  emitAlertDispatch(payload: unknown): void {
    this.safeEmit(MessagePatterns.ALERT_DISPATCH, payload);
  }

  private safeEmit(pattern: string, payload: unknown): void {
    try {
      this.client.emit(pattern, payload).subscribe({
        error: (err) => this.logger.error(`Failed to emit ${pattern}: ${err.message}`),
      });
    } catch (err) {
      this.logger.error(`Emit ${pattern} threw: ${(err as Error).message}`);
    }
  }
}
