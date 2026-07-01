import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginate, PaginatedResult } from 'src/common/dto/pagination.dto';
import { RiskLevel } from 'src/common/enums';
import { Site } from './entities/site.entity';
import { Zone } from './entities/zone.entity';
import {
  CreateSiteDto,
  CreateZoneDto,
  QuerySitesDto,
  UpdateSiteDto,
  UpdateZoneDto,
} from './dto/site.dto';

@Injectable()
export class SitesService {
  constructor(
    @InjectRepository(Site) private readonly sites: Repository<Site>,
    @InjectRepository(Zone) private readonly zones: Repository<Zone>,
  ) {}

  create(dto: CreateSiteDto): Promise<Site> {
    return this.sites.save(this.sites.create(dto));
  }

  async findAll(query: QuerySitesDto): Promise<PaginatedResult<Site>> {
    const qb = this.sites.createQueryBuilder('s');
    if (query.organizationId)
      qb.andWhere('s.organization_id = :orgId', { orgId: query.organizationId });
    if (query.riskLevel) qb.andWhere('s.currentRiskLevel = :rl', { rl: query.riskLevel });
    if (query.search) qb.andWhere('s.name ILIKE :s', { s: `%${query.search}%` });
    qb.orderBy(`s.${query.sortBy}`, query.sortOrder).skip(query.skip).take(query.limit);
    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, query.page, query.limit);
  }

  async findById(id: string): Promise<Site> {
    const site = await this.sites.findOne({ where: { id } });
    if (!site) throw new NotFoundException('Site not found');
    return site;
  }

  async update(id: string, dto: UpdateSiteDto): Promise<Site> {
    const site = await this.findById(id);
    Object.assign(site, dto);
    return this.sites.save(site);
  }

  async remove(id: string): Promise<void> {
    const site = await this.findById(id);
    await this.sites.softRemove(site);
  }

  /** Update the aggregate live risk score/level for a site. */
  async setRiskLevel(id: string, level: RiskLevel, score: number): Promise<void> {
    await this.sites.update(id, { currentRiskLevel: level, riskScore: score });
  }

  // ---- Zones ----

  async createZone(siteId: string, dto: CreateZoneDto): Promise<Zone> {
    await this.findById(siteId);
    return this.zones.save(this.zones.create({ ...dto, siteId }));
  }

  findZones(siteId: string): Promise<Zone[]> {
    return this.zones.find({ where: { siteId }, order: { name: 'ASC' } });
  }

  async findZone(id: string): Promise<Zone> {
    const zone = await this.zones.findOne({ where: { id } });
    if (!zone) throw new NotFoundException('Zone not found');
    return zone;
  }

  async updateZone(id: string, dto: UpdateZoneDto): Promise<Zone> {
    const zone = await this.findZone(id);
    Object.assign(zone, dto);
    return this.zones.save(zone);
  }

  async removeZone(id: string): Promise<void> {
    const zone = await this.findZone(id);
    await this.zones.softRemove(zone);
  }
}
