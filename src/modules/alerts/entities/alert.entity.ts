import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { AlertSeverity, AlertStatus, HazardType } from 'src/common/enums';
import { Device } from 'src/modules/devices/entities/device.entity';
import { User } from 'src/modules/users/entities/user.entity';

/**
 * A hazard alert raised by the rule engine when telemetry crosses a
 * threshold or an event (fall / collision / restricted-zone entry) fires.
 */
@Entity('alerts')
@Index(['organizationId', 'status', 'createdAt'])
@Index(['siteId', 'severity'])
export class Alert extends BaseEntity {
  @Column({ type: 'enum', enum: HazardType })
  hazardType: HazardType;

  @Column({ type: 'enum', enum: AlertSeverity })
  severity: AlertSeverity;

  @Column({ type: 'enum', enum: AlertStatus, default: AlertStatus.OPEN })
  status: AlertStatus;

  @Column({ length: 300 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'jsonb', nullable: true })
  context?: Record<string, unknown>;

  @Column({ type: 'double precision', nullable: true })
  latitude?: number;

  @Column({ type: 'double precision', nullable: true })
  longitude?: number;

  @Column({ name: 'organization_id' })
  organizationId: string;

  @Column({ name: 'site_id', nullable: true })
  siteId?: string | null;

  @ManyToOne(() => Device, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'device_id' })
  device?: Device | null;

  @Column({ name: 'device_id', nullable: true })
  deviceId?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'acknowledged_by_id' })
  acknowledgedBy?: User | null;

  @Column({ name: 'acknowledged_by_id', nullable: true })
  acknowledgedById?: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  acknowledgedAt?: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  resolvedAt?: Date | null;

  @Column({ type: 'text', nullable: true })
  resolutionNote?: string;
}
