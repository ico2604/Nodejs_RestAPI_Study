import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginate, PaginatedResult } from 'src/common/dto/pagination.dto';
import { AlertSeverity, AlertStatus } from 'src/common/enums';
import { MessagingService } from 'src/messaging/messaging.service';
import { Alert } from './entities/alert.entity';
import {
  AcknowledgeAlertDto,
  CreateAlertDto,
  QueryAlertsDto,
  ResolveAlertDto,
} from './dto/alert.dto';

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(
    @InjectRepository(Alert) private readonly repo: Repository<Alert>,
    private readonly messaging: MessagingService,
  ) {}

  /**
   * Persists an alert and enqueues it for asynchronous multi-channel
   * dispatch (push / SMS / email / webhook) via RabbitMQ.
   */
  async createAndDispatch(input: Partial<Alert> & Pick<Alert, 'hazardType' | 'severity' | 'title' | 'organizationId'>): Promise<Alert> {
    const alert = await this.repo.save(this.repo.create(input));
    this.messaging.emitAlertDispatch({
      alertId: alert.id,
      organizationId: alert.organizationId,
      siteId: alert.siteId,
      severity: alert.severity,
      hazardType: alert.hazardType,
      title: alert.title,
    });
    return alert;
  }

  create(dto: CreateAlertDto): Promise<Alert> {
    return this.createAndDispatch(dto);
  }

  async findAll(query: QueryAlertsDto): Promise<PaginatedResult<Alert>> {
    const qb = this.repo.createQueryBuilder('a');
    if (query.organizationId)
      qb.andWhere('a.organization_id = :orgId', { orgId: query.organizationId });
    if (query.siteId) qb.andWhere('a.site_id = :siteId', { siteId: query.siteId });
    if (query.hazardType) qb.andWhere('a.hazardType = :h', { h: query.hazardType });
    if (query.severity) qb.andWhere('a.severity = :s', { s: query.severity });
    if (query.status) qb.andWhere('a.status = :st', { st: query.status });
    qb.orderBy(`a.${query.sortBy}`, query.sortOrder).skip(query.skip).take(query.limit);
    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, query.page, query.limit);
  }

  async findById(id: string): Promise<Alert> {
    const alert = await this.repo.findOne({ where: { id } });
    if (!alert) throw new NotFoundException('Alert not found');
    return alert;
  }

  async acknowledge(id: string, userId: string, dto: AcknowledgeAlertDto): Promise<Alert> {
    const alert = await this.findById(id);
    if (alert.status !== AlertStatus.OPEN && alert.status !== AlertStatus.ESCALATED) {
      throw new BadRequestException(`Cannot acknowledge an alert in status ${alert.status}`);
    }
    alert.status = AlertStatus.ACKNOWLEDGED;
    alert.acknowledgedById = userId;
    alert.acknowledgedAt = new Date();
    if (dto.note) {
      alert.context = { ...(alert.context ?? {}), acknowledgeNote: dto.note };
    }
    return this.repo.save(alert);
  }

  async resolve(id: string, dto: ResolveAlertDto): Promise<Alert> {
    const alert = await this.findById(id);
    if (alert.status === AlertStatus.RESOLVED) {
      throw new BadRequestException('Alert already resolved');
    }
    alert.status = dto.status ?? AlertStatus.RESOLVED;
    alert.resolvedAt = new Date();
    alert.resolutionNote = dto.resolutionNote;
    return this.repo.save(alert);
  }

  /** Dashboard aggregate: open alert counts by severity for an org/site. */
  async summary(organizationId: string, siteId?: string) {
    const qb = this.repo
      .createQueryBuilder('a')
      .select('a.severity', 'severity')
      .addSelect('COUNT(*)', 'count')
      .where('a.organization_id = :orgId', { orgId: organizationId })
      .andWhere('a.status IN (:...open)', {
        open: [AlertStatus.OPEN, AlertStatus.ESCALATED, AlertStatus.ACKNOWLEDGED],
      })
      .groupBy('a.severity');
    if (siteId) qb.andWhere('a.site_id = :siteId', { siteId });
    const rows = await qb.getRawMany<{ severity: AlertSeverity; count: string }>();
    const bySeverity = Object.fromEntries(
      Object.values(AlertSeverity).map((s) => [s, 0]),
    ) as Record<AlertSeverity, number>;
    let total = 0;
    for (const r of rows) {
      bySeverity[r.severity] = Number(r.count);
      total += Number(r.count);
    }
    return { total, bySeverity };
  }
}
