import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';

/**
 * Tenant / customer organization. All data is scoped to an organization to
 * provide multi-tenant isolation for LINSOL's B2B customers.
 */
@Entity('organizations')
export class Organization extends BaseEntity {
  @Index({ unique: true })
  @Column({ length: 120 })
  name: string;

  @Column({ length: 60, nullable: true })
  businessRegistrationNo?: string;

  @Column({ length: 120, nullable: true })
  industry?: string;

  @Column({ length: 200, nullable: true })
  contactEmail?: string;

  @Column({ length: 40, nullable: true })
  contactPhone?: string;

  @Column({ default: true })
  active: boolean;

  // Reverse relations declared lazily to avoid import cycles.
  @OneToMany('Site', 'organization')
  sites?: unknown[];

  @OneToMany('User', 'organization')
  users?: unknown[];
}
