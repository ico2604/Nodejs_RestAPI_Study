import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginate, PaginatedResult } from 'src/common/dto/pagination.dto';
import { Organization } from './entities/organization.entity';
import {
  CreateOrganizationDto,
  QueryOrganizationsDto,
  UpdateOrganizationDto,
} from './dto/organization.dto';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization) private readonly repo: Repository<Organization>,
  ) {}

  create(dto: CreateOrganizationDto): Promise<Organization> {
    return this.repo.save(this.repo.create(dto));
  }

  async findAll(query: QueryOrganizationsDto): Promise<PaginatedResult<Organization>> {
    const qb = this.repo.createQueryBuilder('o');
    if (query.search) {
      qb.where('o.name ILIKE :s', { s: `%${query.search}%` });
    }
    qb.orderBy(`o.${query.sortBy}`, query.sortOrder).skip(query.skip).take(query.limit);
    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, query.page, query.limit);
  }

  async findById(id: string): Promise<Organization> {
    const org = await this.repo.findOne({ where: { id } });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }

  async update(id: string, dto: UpdateOrganizationDto): Promise<Organization> {
    const org = await this.findById(id);
    Object.assign(org, dto);
    return this.repo.save(org);
  }

  async remove(id: string): Promise<void> {
    const org = await this.findById(id);
    await this.repo.softRemove(org);
  }
}
