import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { paginate, PaginatedResult } from 'src/common/dto/pagination.dto';
import { MessagingService } from 'src/messaging/messaging.service';
import { DevicesService } from 'src/modules/devices/devices.service';
import { AlertsService } from 'src/modules/alerts/alerts.service';
import { Telemetry } from './entities/telemetry.entity';
import { IngestTelemetryDto, QueryTelemetryDto, TelemetryReadingDto } from './dto/telemetry.dto';
import { HazardRulesEngine } from './hazard-rules.engine';

@Injectable()
export class TelemetryService {
  private readonly logger = new Logger(TelemetryService.name);

  constructor(
    @InjectRepository(Telemetry) private readonly repo: Repository<Telemetry>,
    private readonly devices: DevicesService,
    private readonly alerts: AlertsService,
    private readonly rules: HazardRulesEngine,
    private readonly messaging: MessagingService,
  ) {}

  /**
   * Ingest a batch of telemetry from an authenticated device.
   * Persists readings, updates the device heartbeat, runs the hazard rule
   * engine synchronously (fast) and enqueues heavy post-processing to the
   * worker via RabbitMQ.
   */
  async ingest(serialNumber: string, dto: IngestTelemetryDto) {
    const device = await this.devices.findBySerial(serialNumber);
    if (!device) throw new NotFoundException('Unknown device');

    const entities = dto.readings.map((r) =>
      this.repo.create({
        type: r.type,
        payload: r.payload,
        value: r.value,
        unit: r.unit,
        latitude: r.latitude,
        longitude: r.longitude,
        recordedAt: new Date(r.recordedAt),
        deviceId: device.id,
        organizationId: device.organizationId,
        siteId: device.siteId ?? null,
      }),
    );
    await this.repo.save(entities);

    // Update device liveness snapshot from the most recent reading.
    const last = dto.readings[dto.readings.length - 1];
    await this.devices.touchHeartbeat(device.id, {
      latitude: last.latitude,
      longitude: last.longitude,
      batteryLevel: Number((last.payload as any)?.level) || undefined,
    });

    // Real-time hazard evaluation.
    let raisedAlerts = 0;
    for (const reading of dto.readings) {
      const hazards = this.rules.evaluate(reading);
      for (const h of hazards) {
        await this.alerts.createAndDispatch({
          hazardType: h.hazardType,
          severity: h.severity,
          title: h.title,
          description: h.description,
          context: h.context,
          organizationId: device.organizationId,
          siteId: device.siteId ?? null,
          deviceId: device.id,
          latitude: reading.latitude,
          longitude: reading.longitude,
        });
        raisedAlerts += 1;
      }
    }

    // Fan-out to worker for async aggregation (risk scoring, analytics).
    this.messaging.emitTelemetryIngested({
      deviceId: device.id,
      organizationId: device.organizationId,
      siteId: device.siteId,
      count: entities.length,
    });

    return { accepted: entities.length, alertsRaised: raisedAlerts };
  }

  async findAll(query: QueryTelemetryDto): Promise<PaginatedResult<Telemetry>> {
    const qb = this.repo.createQueryBuilder('t');
    if (query.deviceId) qb.andWhere('t.device_id = :d', { d: query.deviceId });
    if (query.type) qb.andWhere('t.type = :type', { type: query.type });
    if (query.from && query.to) {
      qb.andWhere('t.recordedAt BETWEEN :from AND :to', { from: query.from, to: query.to });
    }
    qb.orderBy('t.recordedAt', query.sortOrder).skip(query.skip).take(query.limit);
    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, query.page, query.limit);
  }

  async latestForDevice(deviceId: string, limit = 50): Promise<Telemetry[]> {
    return this.repo.find({
      where: { deviceId },
      order: { recordedAt: 'DESC' },
      take: Math.min(limit, 200),
    });
  }
}
