import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from 'src/common/decorators';
import type { AuthUser } from 'src/common/decorators';
import { Role } from 'src/common/enums';
import { AlertsService } from './alerts.service';
import {
  AcknowledgeAlertDto,
  CreateAlertDto,
  QueryAlertsDto,
  ResolveAlertDto,
} from './dto/alert.dto';

@ApiTags('alerts')
@ApiBearerAuth()
@Controller('alerts')
export class AlertsController {
  constructor(private readonly service: AlertsService) {}

  @Post()
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Manually raise an alert' })
  create(@Body() dto: CreateAlertDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List alerts (paginated, filterable)' })
  findAll(@Query() query: QueryAlertsDto) {
    return this.service.findAll(query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Open alert counts by severity (dashboard)' })
  summary(@Query('organizationId') organizationId: string, @Query('siteId') siteId?: string) {
    return this.service.summary(organizationId, siteId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an alert' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findById(id);
  }

  @Patch(':id/acknowledge')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Acknowledge an alert' })
  acknowledge(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: AcknowledgeAlertDto,
  ) {
    return this.service.acknowledge(id, user.sub, dto);
  }

  @Patch(':id/resolve')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Resolve or mark false-positive' })
  resolve(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ResolveAlertDto) {
    return this.service.resolve(id, dto);
  }
}
