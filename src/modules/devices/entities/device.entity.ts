import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { DeviceStatus, DeviceType } from 'src/common/enums';
import { Site } from 'src/modules/sites/entities/site.entity';
import { User } from 'src/modules/users/entities/user.entity';

/**
 * A physical IoT safety device (Acoustic F / Acoustic S / SkyShield /
 * gas sensor / smart helmet). Optionally assigned to a worker.
 */
@Entity('devices')
@Index(['organizationId', 'status'])
export class Device extends BaseEntity {
  /** Manufacturer serial number, globally unique. */
  @Index({ unique: true })
  @Column({ length: 100 })
  serialNumber: string;

  @Column({ length: 120, nullable: true })
  name?: string;

  @Column({ type: 'enum', enum: DeviceType })
  type: DeviceType;

  @Column({ type: 'enum', enum: DeviceStatus, default: DeviceStatus.INACTIVE })
  status: DeviceStatus;

  @Column({ length: 40, nullable: true })
  firmwareVersion?: string;

  @Column({ type: 'smallint', nullable: true })
  batteryLevel?: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastSeenAt?: Date | null;

  @Column({ type: 'double precision', nullable: true })
  lastLatitude?: number;

  @Column({ type: 'double precision', nullable: true })
  lastLongitude?: number;

  @Column({ name: 'organization_id' })
  organizationId: string;

  @ManyToOne(() => Site, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'site_id' })
  site?: Site | null;

  @Column({ name: 'site_id', nullable: true })
  siteId?: string | null;

  /** Worker the wearable is currently assigned to. */
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'assigned_user_id' })
  assignedUser?: User | null;

  @Column({ name: 'assigned_user_id', nullable: true })
  assignedUserId?: string | null;
}
