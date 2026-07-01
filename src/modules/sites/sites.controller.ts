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
import { SitesService } from './sites.service';
import {
  CreateSiteDto,
  CreateZoneDto,
  QuerySitesDto,
  UpdateSiteDto,
  UpdateZoneDto,
} from './dto/site.dto';

@ApiTags('sites')
@ApiBearerAuth()
@Controller('sites')
export class SitesController {
  constructor(private readonly service: SitesService) {}

  @Post()
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN)
  @ApiOperation({ summary: 'Create a work site' })
  create(@Body() dto: CreateSiteDto) {
    return this.service.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List sites (paginated)' })
  findAll(@Query() query: QuerySitesDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a site' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findById(id);
  }

  @Patch(':id')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Update a site' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateSiteDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN)
  @ApiOperation({ summary: 'Soft-delete a site' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }

  // ---- Zones ----

  @Post(':id/zones')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Create a zone within a site' })
  createZone(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateZoneDto) {
    return this.service.createZone(id, dto);
  }

  @Get(':id/zones')
  @ApiOperation({ summary: 'List zones of a site' })
  findZones(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findZones(id);
  }

  @Patch('zones/:zoneId')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Update a zone' })
  updateZone(@Param('zoneId', ParseUUIDPipe) zoneId: string, @Body() dto: UpdateZoneDto) {
    return this.service.updateZone(zoneId, dto);
  }

  @Delete('zones/:zoneId')
  @HttpCode(204)
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Delete a zone' })
  removeZone(@Param('zoneId', ParseUUIDPipe) zoneId: string) {
    return this.service.removeZone(zoneId);
  }
}
