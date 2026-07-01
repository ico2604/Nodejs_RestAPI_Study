import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppConfig } from 'src/config/configuration';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const db = config.get('db', { infer: true });
        return {
          type: 'postgres',
          host: db.host,
          port: db.port,
          username: db.username,
          password: db.password,
          database: db.database,
          ssl: db.ssl ? { rejectUnauthorized: false } : false,
          synchronize: db.synchronize,
          logging: db.logging,
          autoLoadEntities: true,
          migrations: [__dirname + '/migrations/*.{ts,js}'],
          migrationsTableName: 'typeorm_migrations',
          // Connection pool + resilience tuning for traffic stability.
          extra: {
            max: db.maxPool,
            connectionTimeoutMillis: 5000,
            idleTimeoutMillis: 30000,
          },
          retryAttempts: 10,
          retryDelay: 3000,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
