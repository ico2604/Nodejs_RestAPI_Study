import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginate, PaginatedResult } from 'src/common/dto/pagination.dto';
import { DeviceStatus } from 'src/common/enums';
import { Device } from './entities/device.entity';
import { CreateDeviceDto, QueryDevicesDto, UpdateDeviceDto } from './dto/device.dto';

@Injectable()
export class DevicesService {
  constructor(@InjectRepository(Device) private readonly repo: Repository<Device>) {}

  create(dto: CreateDeviceDto): Promise<Device> {
    return this.repo.save(this.repo.create(dto));
  }

  async findAll(query: QueryDevicesDto): Promise<PaginatedResult<Device>> {
    const qb = this.repo.createQueryBuilder('d');
    if (query.organizationId)
      qb.andWhere('d.organization_id = :orgId', { orgId: query.organizationId });
    if (query.siteId) qb.andWhere('d.site_id = :siteId', { siteId: query.siteId });
    if (query.type) qb.andWhere('d.type = :type', { type: query.type });
    if (query.status) qb.andWhere('d.status = :status', { status: query.status });
    qb.orderBy(`d.${query.sortBy}`, query.sortOrder).skip(query.skip).take(query.limit);
    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, query.page, query.limit);
  }

  async findById(id: string): Promise<Device> {
    const device = await this.repo.findOne({ where: { id } });
    if (!device) throw new NotFoundException('Device not found');
    return device;
  }

  async findBySerial(serialNumber: string): Promise<Device | null> {
    return this.repo.findOne({ where: { serialNumber } });
  }

  async update(id: string, dto: UpdateDeviceDto): Promise<Device> {
    const device = await this.findById(id);
    Object.assign(device, dto);
    return this.repo.save(device);
  }

  async remove(id: string): Promise<void> {
    const device = await this.findById(id);
    await this.repo.softRemove(device);
  }

  /** Update the last-seen heartbeat + location snapshot from telemetry. */
  async touchHeartbeat(
    id: string,
    data: { latitude?: number; longitude?: number; batteryLevel?: number },
  ): Promise<void> {
    await this.repo.update(id, {
      lastSeenAt: new Date(),
      status: DeviceStatus.ACTIVE,
      lastLatitude: data.latitude,
      lastLongitude: data.longitude,
      batteryLevel: data.batteryLevel,
    });
  }
}
