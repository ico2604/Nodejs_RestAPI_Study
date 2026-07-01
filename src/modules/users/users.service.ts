import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { Brackets, Repository } from 'typeorm';
import { AppConfig } from 'src/config/configuration';
import { paginate, PaginatedResult } from 'src/common/dto/pagination.dto';
import { User } from './entities/user.entity';
import { CreateUserDto, QueryUsersDto, UpdateUserDto } from './dto/user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  private argonOptions() {
    const a = this.config.get('argon', { infer: true });
    return {
      type: argon2.argon2id,
      memoryCost: a.memoryCost,
      timeCost: a.timeCost,
      parallelism: a.parallelism,
    } as const;
  }

  async hashPassword(plain: string): Promise<string> {
    return argon2.hash(plain, this.argonOptions());
  }

  async verifyPassword(hash: string, plain: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      return false;
    }
  }

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.repo.findOne({ where: { email: dto.email.toLowerCase() } });
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    const user = this.repo.create({
      email: dto.email.toLowerCase(),
      passwordHash: await this.hashPassword(dto.password),
      fullName: dto.fullName,
      phone: dto.phone,
      role: dto.role,
      organizationId: dto.organizationId ?? null,
    });
    return this.repo.save(user);
  }

  async findByEmailWithSecret(email: string): Promise<User | null> {
    return this.repo
      .createQueryBuilder('u')
      .addSelect(['u.passwordHash', 'u.refreshTokenHash'])
      .where('u.email = :email', { email: email.toLowerCase() })
      .getOne();
  }

  async findById(id: string): Promise<User> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async findAll(query: QueryUsersDto): Promise<PaginatedResult<User>> {
    const qb = this.repo.createQueryBuilder('u');
    if (query.role) qb.andWhere('u.role = :role', { role: query.role });
    if (query.organizationId)
      qb.andWhere('u.organization_id = :orgId', { orgId: query.organizationId });
    if (query.search) {
      qb.andWhere(
        new Brackets((w) => {
          w.where('u.fullName ILIKE :s', { s: `%${query.search}%` }).orWhere(
            'u.email ILIKE :s',
            { s: `%${query.search}%` },
          );
        }),
      );
    }
    qb.orderBy(`u.${query.sortBy}`, query.sortOrder).skip(query.skip).take(query.limit);
    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, query.page, query.limit);
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);
    if (dto.password) {
      user.passwordHash = await this.hashPassword(dto.password);
    }
    if (dto.email && dto.email.toLowerCase() !== user.email) {
      const dup = await this.repo.findOne({ where: { email: dto.email.toLowerCase() } });
      if (dup) throw new ConflictException('Email already registered');
      user.email = dto.email.toLowerCase();
    }
    Object.assign(user, {
      fullName: dto.fullName ?? user.fullName,
      phone: dto.phone ?? user.phone,
      role: dto.role ?? user.role,
      active: dto.active ?? user.active,
      organizationId: dto.organizationId ?? user.organizationId,
    });
    return this.repo.save(user);
  }

  async remove(id: string): Promise<void> {
    const user = await this.findById(id);
    await this.repo.softRemove(user);
  }

  async setRefreshTokenHash(id: string, hash: string | null): Promise<void> {
    await this.repo.update(id, { refreshTokenHash: hash });
  }

  async updateLastLogin(id: string): Promise<void> {
    await this.repo.update(id, { lastLoginAt: new Date() });
  }
}
