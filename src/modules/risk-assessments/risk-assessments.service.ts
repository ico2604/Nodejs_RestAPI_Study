import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginate, PaginatedResult } from 'src/common/dto/pagination.dto';
import { RiskAssessmentStatus } from 'src/common/enums';
import { RiskAssessment } from './entities/risk-assessment.entity';
import {
  CreateRiskAssessmentDto,
  QueryRiskAssessmentsDto,
  UpdateRiskAssessmentDto,
} from './dto/risk-assessment.dto';

@Injectable()
export class RiskAssessmentsService {
  constructor(
    @InjectRepository(RiskAssessment) private readonly repo: Repository<RiskAssessment>,
  ) {}

  create(dto: CreateRiskAssessmentDto, userId?: string): Promise<RiskAssessment> {
    return this.repo.save(this.repo.create({ ...dto, hazards: dto.hazards ?? [], createdById: userId ?? null }));
  }

  async findAll(query: QueryRiskAssessmentsDto): Promise<PaginatedResult<RiskAssessment>> {
    const qb = this.repo.createQueryBuilder('r');
    if (query.organizationId) qb.andWhere('r.organization_id = :o', { o: query.organizationId });
    if (query.siteId) qb.andWhere('r.site_id = :s', { s: query.siteId });
    if (query.status) qb.andWhere('r.status = :st', { st: query.status });
    qb.orderBy(`r.${query.sortBy}`, query.sortOrder).skip(query.skip).take(query.limit);
    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, query.page, query.limit);
  }

  async findById(id: string): Promise<RiskAssessment> {
    const ra = await this.repo.findOne({ where: { id } });
    if (!ra) throw new NotFoundException('Risk assessment not found');
    return ra;
  }

  async update(id: string, dto: UpdateRiskAssessmentDto): Promise<RiskAssessment> {
    const ra = await this.findById(id);
    Object.assign(ra, dto);
    return this.repo.save(ra);
  }

  async approve(id: string, userId: string): Promise<RiskAssessment> {
    const ra = await this.findById(id);
    ra.status = RiskAssessmentStatus.APPROVED;
    ra.approvedById = userId;
    ra.approvedAt = new Date();
    return this.repo.save(ra);
  }

  async remove(id: string): Promise<void> {
    await this.repo.softRemove(await this.findById(id));
  }
}
