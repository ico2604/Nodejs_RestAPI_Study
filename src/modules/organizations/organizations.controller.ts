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
import { OrganizationsService } from './organizations.service';
import {
  CreateOrganizationDto,
  QueryOrganizationsDto,
  UpdateOrganizationDto,
} from './dto/organization.dto';

@ApiTags('organizations')
@ApiBearerAuth()
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly service: OrganizationsService) {}

  @Post()
  @Roles(Role.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Create an organization (tenant)' })
  create(@Body() dto: CreateOrganizationDto) {
    return this.service.create(dto);
  }

  @Get()
  @Roles(Role.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'List organizations' })
  findAll(@Query() query: QueryOrganizationsDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN)
  @ApiOperation({ summary: 'Get an organization' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findById(id);
  }

  @Patch(':id')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN)
  @ApiOperation({ summary: 'Update an organization' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOrganizationDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles(Role.PLATFORM_ADMIN)
  @ApiOperation({ summary: 'Soft-delete an organization' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
