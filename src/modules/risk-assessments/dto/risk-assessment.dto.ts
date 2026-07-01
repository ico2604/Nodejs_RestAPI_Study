import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { RiskAssessmentStatus, RiskLevel } from 'src/common/enums';
import { PaginationQueryDto } from 'src/common/dto/pagination.dto';

export class CreateRiskAssessmentDto {
  @ApiProperty() @IsString() @MaxLength(200) title: string;
  @ApiProperty() @IsUUID() organizationId: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() siteId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) activity?: string;
  @ApiPropertyOptional({ type: [Object] }) @IsOptional() @IsArray() hazards?: Array<Record<string, unknown>>;
}

export class UpdateRiskAssessmentDto extends PartialType(CreateRiskAssessmentDto) {
  @ApiPropertyOptional({ enum: RiskAssessmentStatus }) @IsOptional() @IsEnum(RiskAssessmentStatus) status?: RiskAssessmentStatus;
  @ApiPropertyOptional({ enum: RiskLevel }) @IsOptional() @IsEnum(RiskLevel) residualRiskLevel?: RiskLevel;
}

export class QueryRiskAssessmentsDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() organizationId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() siteId?: string;
  @ApiPropertyOptional({ enum: RiskAssessmentStatus }) @IsOptional() @IsEnum(RiskAssessmentStatus) status?: RiskAssessmentStatus;
}
