/** Message pattern / routing keys used across the RabbitMQ topology. */
export const MessagePatterns = {
  /** A raw telemetry batch was ingested and must be processed by a worker. */
  TELEMETRY_INGESTED: 'telemetry.ingested',
  /** An alert must be dispatched (push/SMS/email/webhook). */
  ALERT_DISPATCH: 'alert.dispatch',
} as const;

/** Injection token for the RabbitMQ client proxy. */
export const RABBITMQ_CLIENT = 'RABBITMQ_CLIENT';
