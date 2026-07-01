/**
 * Centralised typed configuration loaded from environment variables.
 * Access via `ConfigService<AppConfig, true>`.
 */
export interface AppConfig {
  app: {
    env: string;
    name: string;
    port: number;
    globalPrefix: string;
    apiVersion: string;
    corsOrigins: string[];
    logLevel: string;
  };
  db: {
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
    ssl: boolean;
    synchronize: boolean;
    logging: boolean;
    maxPool: number;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
    ttl: number;
  };
  rabbitmq: {
    url: string;
    telemetryQueue: string;
    alertQueue: string;
    prefetch: number;
  };
  jwt: {
    accessSecret: string;
    accessTtl: string;
    refreshSecret: string;
    refreshTtl: string;
  };
  argon: {
    memoryCost: number;
    timeCost: number;
    parallelism: number;
  };
  device: {
    hmacSecret: string;
  };
  throttle: {
    ttl: number;
    limit: number;
    ingestLimit: number;
  };
}

const toBool = (v: string | undefined, fallback = false): boolean =>
  v === undefined ? fallback : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());

const toInt = (v: string | undefined, fallback: number): number => {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) ? n : fallback;
};

export default (): AppConfig => ({
  app: {
    env: process.env.NODE_ENV ?? 'development',
    name: process.env.APP_NAME ?? 'safety-nova-api',
    port: toInt(process.env.APP_PORT, 3000),
    globalPrefix: process.env.APP_GLOBAL_PREFIX ?? 'api',
    apiVersion: process.env.API_VERSION ?? '1',
    corsOrigins: (process.env.CORS_ORIGINS ?? '*')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    logLevel: process.env.LOG_LEVEL ?? 'info',
  },
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: toInt(process.env.DB_PORT, 5432),
    username: process.env.DB_USERNAME ?? 'safety_nova',
    password: process.env.DB_PASSWORD ?? 'safety_nova',
    database: process.env.DB_DATABASE ?? 'safety_nova',
    ssl: toBool(process.env.DB_SSL),
    synchronize: toBool(process.env.DB_SYNCHRONIZE),
    logging: toBool(process.env.DB_LOGGING),
    maxPool: toInt(process.env.DB_MAX_POOL, 20),
  },
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: toInt(process.env.REDIS_PORT, 6379),
    password: process.env.REDIS_PASSWORD || undefined,
    ttl: toInt(process.env.REDIS_TTL, 60),
  },
  rabbitmq: {
    url: process.env.RABBITMQ_URL ?? 'amqp://localhost:5672',
    telemetryQueue: process.env.RABBITMQ_TELEMETRY_QUEUE ?? 'telemetry.ingest',
    alertQueue: process.env.RABBITMQ_ALERT_QUEUE ?? 'alerts.dispatch',
    prefetch: toInt(process.env.RABBITMQ_PREFETCH, 20),
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev_access_secret',
    accessTtl: process.env.JWT_ACCESS_TTL ?? '900s',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'dev_refresh_secret',
    refreshTtl: process.env.JWT_REFRESH_TTL ?? '30d',
  },
  argon: {
    memoryCost: toInt(process.env.ARGON_MEMORY_COST, 19456),
    timeCost: toInt(process.env.ARGON_TIME_COST, 2),
    parallelism: toInt(process.env.ARGON_PARALLELISM, 1),
  },
  device: {
    hmacSecret: process.env.DEVICE_HMAC_SECRET ?? 'dev_device_hmac_secret',
  },
  throttle: {
    ttl: toInt(process.env.THROTTLE_TTL, 60),
    limit: toInt(process.env.THROTTLE_LIMIT, 120),
    ingestLimit: toInt(process.env.THROTTLE_INGEST_LIMIT, 1000),
  },
});
