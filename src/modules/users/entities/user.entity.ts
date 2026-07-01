import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from 'src/common/entities/base.entity';
import { Role } from 'src/common/enums';
import { Organization } from 'src/modules/organizations/entities/organization.entity';

@Entity('users')
@Index(['organization', 'email'])
export class User extends BaseEntity {
  @Index({ unique: true })
  @Column({ length: 200 })
  email: string;

  /** Argon2id hash. Never selected by default to avoid accidental leaks. */
  @Column({ select: false })
  passwordHash: string;

  @Column({ length: 100 })
  fullName: string;

  @Column({ length: 40, nullable: true })
  phone?: string;

  @Column({ type: 'enum', enum: Role, default: Role.WORKER })
  role: Role;

  @Column({ default: true })
  active: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  lastLoginAt?: Date | null;

  /** Hashed refresh token for rotation / revocation. Not selected by default. */
  @Column({ nullable: true, select: false })
  refreshTokenHash?: string | null;

  @ManyToOne(() => Organization, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'organization_id' })
  organization?: Organization | null;

  @Column({ name: 'organization_id', nullable: true })
  organizationId?: string | null;
}
