import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { RiskAssessmentStatus, RiskLevel } from 'src/common/enums';
import { Site } from 'src/modules/sites/entities/site.entity';
import { User } from 'src/modules/users/entities/user.entity';

/**
 * A JSA / risk assessment record. Supports the deck's "Proof of obligation"
 * value proposition: auto-generated legal records and audit-ready evidence
 * (e.g. Serious Accidents Punishment Act compliance).
 */
@Entity('risk_assessments')
@Index(['organizationId', 'status'])
export class RiskAssessment extends BaseEntity {
  @Column({ length: 200 })
  title: string;

  @Column({ length: 120, nullable: true })
  activity?: string;

  @Column({ type: 'enum', enum: RiskAssessmentStatus, default: RiskAssessmentStatus.DRAFT })
  status: RiskAssessmentStatus;

  @Column({ type: 'enum', enum: RiskLevel, default: RiskLevel.LOW })
  residualRiskLevel: RiskLevel;

  /**
   * List of identified hazards with likelihood/severity/controls, e.g.:
   * [{ hazard, likelihood, severity, riskScore, controls }]
   */
  @Column({ type: 'jsonb', default: () => "'[]'" })
  hazards: Array<Record<string, unknown>>;

  @Column({ name: 'organization_id' })
  organizationId: string;

  @ManyToOne(() => Site, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'site_id' })
  site?: Site | null;

  @Column({ name: 'site_id', nullable: true })
  siteId?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by_id' })
  createdBy?: User | null;

  @Column({ name: 'created_by_id', nullable: true })
  createdById?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'approved_by_id' })
  approvedBy?: User | null;

  @Column({ name: 'approved_by_id', nullable: true })
  approvedById?: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  approvedAt?: Date | null;
}
