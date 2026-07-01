import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from 'src/common/decorators';
import type { AuthUser } from 'src/common/decorators';
import { Role } from 'src/common/enums';
import { RiskAssessmentsService } from './risk-assessments.service';
import { CreateRiskAssessmentDto, QueryRiskAssessmentsDto, UpdateRiskAssessmentDto } from './dto/risk-assessment.dto';

@ApiTags('risk-assessments')
@ApiBearerAuth()
@Controller('risk-assessments')
export class RiskAssessmentsController {
  constructor(private readonly service: RiskAssessmentsService) {}

  @Post()
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Create a risk assessment (JSA)' })
  create(@Body() dto: CreateRiskAssessmentDto, @CurrentUser() user: AuthUser) {
    return this.service.create(dto, user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'List risk assessments' })
  findAll(@Query() query: QueryRiskAssessmentsDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a risk assessment' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findById(id);
  }

  @Patch(':id')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Update a risk assessment' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRiskAssessmentDto) {
    return this.service.update(id, dto);
  }

  @Patch(':id/approve')
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN, Role.SAFETY_MANAGER)
  @ApiOperation({ summary: 'Approve a risk assessment' })
  approve(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.service.approve(id, user.sub);
  }

  @Delete(':id')
  @HttpCode(204)
  @Roles(Role.PLATFORM_ADMIN, Role.ORG_ADMIN)
  @ApiOperation({ summary: 'Archive (soft-delete) a risk assessment' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
