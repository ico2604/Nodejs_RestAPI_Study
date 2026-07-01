import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { TelemetryType } from 'src/common/enums';
import { Device } from 'src/modules/devices/entities/device.entity';

/**
 * Immutable time-series record of a single telemetry reading from a device.
 * High-write table: indexed by (device, recordedAt) for efficient querying.
 * In production this is a candidate for partitioning / TimescaleDB.
 */
@Entity('telemetry')
@Index(['deviceId', 'recordedAt'])
@Index(['organizationId', 'type', 'recordedAt'])
export class Telemetry extends BaseEntity {
  @Column({ type: 'enum', enum: TelemetryType })
  type: TelemetryType;

  /** Flexible payload: gas ppm, dB level, acceleration vector, etc. */
  @Column({ type: 'jsonb' })
  payload: Record<string, unknown>;

  @Column({ type: 'double precision', nullable: true })
  latitude?: number;

  @Column({ type: 'double precision', nullable: true })
  longitude?: number;

  /** Numeric reading used for threshold evaluation (gas ppm, dB, etc.). */
  @Column({ type: 'double precision', nullable: true })
  value?: number;

  @Column({ length: 20, nullable: true })
  unit?: string;

  /** Device-reported timestamp (authoritative for ordering). */
  @Index()
  @Column({ type: 'timestamptz' })
  recordedAt: Date;

  @ManyToOne(() => Device, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'device_id' })
  device: Device;

  @Column({ name: 'device_id' })
  deviceId: string;

  @Column({ name: 'organization_id' })
  organizationId: string;

  @Column({ name: 'site_id', nullable: true })
  siteId?: string | null;
}
