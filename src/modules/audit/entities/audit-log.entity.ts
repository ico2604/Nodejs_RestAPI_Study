import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';

/**
 * Immutable audit trail for compliance evidence ("Proof of obligation").
 * Records who did what, when, and against which resource.
 */
@Entity('audit_logs')
@Index(['organizationId', 'createdAt'])
@Index(['actorId', 'action'])
export class AuditLog extends BaseEntity {
  @Column({ length: 100 })
  action: string;

  @Column({ length: 80 })
  resourceType: string;

  @Column({ length: 100, nullable: true })
  resourceId?: string;

  @Column({ name: 'actor_id', nullable: true })
  actorId?: string | null;

  @Column({ length: 200, nullable: true })
  actorEmail?: string;

  @Column({ name: 'organization_id', nullable: true })
  organizationId?: string | null;

  @Column({ length: 60, nullable: true })
  ipAddress?: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, unknown>;
}
