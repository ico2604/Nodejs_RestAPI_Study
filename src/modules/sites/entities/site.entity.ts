import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { RiskLevel } from 'src/common/enums';
import { Organization } from 'src/modules/organizations/entities/organization.entity';

/**
 * A physical work site (construction site, warehouse, factory floor)
 * monitored by SAFETY NOVA. Holds an aggregate live risk score.
 */
@Entity('sites')
@Index(['organizationId', 'name'])
export class Site extends BaseEntity {
  @Column({ length: 150 })
  name: string;

  @Column({ length: 300, nullable: true })
  address?: string;

  @Column({ type: 'double precision', nullable: true })
  latitude?: number;

  @Column({ type: 'double precision', nullable: true })
  longitude?: number;

  @Column({ type: 'enum', enum: RiskLevel, default: RiskLevel.LOW })
  currentRiskLevel: RiskLevel;

  @Column({ type: 'int', default: 0 })
  riskScore: number;

  @Column({ default: true })
  active: boolean;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column({ name: 'organization_id' })
  organizationId: string;

  @OneToMany('Zone', 'site')
  zones?: unknown[];

  @OneToMany('Device', 'site')
  devices?: unknown[];
}
