import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { RiskLevel } from 'src/common/enums';
import { Site } from './site.entity';

/**
 * A logical / geofenced zone within a site (e.g. "Zone 3 - High Risk").
 * Restricted zones drive access-control alerts described in the deck
 * ("High-risk area (Zone 3) entry restriction").
 */
@Entity('zones')
@Index(['siteId', 'name'])
export class Zone extends BaseEntity {
  @Column({ length: 120 })
  name: string;

  @Column({ length: 300, nullable: true })
  description?: string;

  @Column({ type: 'enum', enum: RiskLevel, default: RiskLevel.LOW })
  riskLevel: RiskLevel;

  /** Whether entry to this zone is restricted (requires authorization). */
  @Column({ default: false })
  restricted: boolean;

  /** GeoJSON-ish polygon boundary stored as JSON (lat/lng points). */
  @Column({ type: 'jsonb', nullable: true })
  boundary?: Array<{ lat: number; lng: number }>;

  @ManyToOne(() => Site, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'site_id' })
  site: Site;

  @Column({ name: 'site_id' })
  siteId: string;
}
