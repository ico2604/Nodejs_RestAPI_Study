import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DevicesModule } from 'src/modules/devices/devices.module';
import { AlertsModule } from 'src/modules/alerts/alerts.module';
import { Telemetry } from './entities/telemetry.entity';
import { TelemetryService } from './telemetry.service';
import { TelemetryController } from './telemetry.controller';
import { HazardRulesEngine } from './hazard-rules.engine';

@Module({
  imports: [TypeOrmModule.forFeature([Telemetry]), DevicesModule, AlertsModule],
  providers: [TelemetryService, HazardRulesEngine],
  controllers: [TelemetryController],
  exports: [TelemetryService],
})
export class TelemetryModule {}
