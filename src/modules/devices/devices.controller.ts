import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from 'src/common/decorators';
import { Role } from 'src/common/enums';
import { DevicesService } from './devices.service';
import { CreateDeviceDto, QueryDevicesDto, UpdateDeviceDto } from './dto/device.dto';

@ApiTags('devices')
@ApiBearerAuth()
@Controller('devices')
export class DevicesController {
  constructor(private readonly service: DevicesService) {}

  @Post()
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Register an IoT safety device' })
  create(@Body() dto: CreateDeviceDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List devices (paginated)' })
  findAll(@Query() query: QueryDevicesDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a device' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findById(id);
  }

  @Patch(':id')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Update a device' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDeviceDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN)
  @ApiOperation({ summary: 'Decommission (soft-delete) a device' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
