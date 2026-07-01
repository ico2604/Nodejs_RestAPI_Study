import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AlertSeverity, AlertStatus, HazardType } from 'src/common/enums';
import { PaginationQueryDto } from 'src/common/dto/pagination.dto';

export class CreateAlertDto {
  @ApiProperty({ enum: HazardType })
  @IsEnum(HazardType)
  hazardType: HazardType;

  @ApiProperty({ enum: AlertSeverity })
  @IsEnum(AlertSeverity)
  severity: AlertSeverity;

  @ApiProperty()
  @IsString()
  @MaxLength(300)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty()
  @IsUUID()
  organizationId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  siteId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  deviceId?: string;
}

export class AcknowledgeAlertDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class ResolveAlertDto {
  @ApiProperty()
  @IsString()
  @MaxLength(2000)
  resolutionNote: string;

  @ApiPropertyOptional({ enum: AlertStatus, default: AlertStatus.RESOLVED })
  @IsOptional()
  @IsEnum(AlertStatus)
  status?: AlertStatus.RESOLVED | AlertStatus.FALSE_POSITIVE;
}

export class QueryAlertsDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  organizationId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  siteId?: string;

  @ApiPropertyOptional({ enum: HazardType })
  @IsOptional()
  @IsEnum(HazardType)
  hazardType?: HazardType;

  @ApiPropertyOptional({ enum: AlertSeverity })
  @IsOptional()
  @IsEnum(AlertSeverity)
  severity?: AlertSeverity;

  @ApiPropertyOptional({ enum: AlertStatus })
  @IsOptional()
  @IsEnum(AlertStatus)
  status?: AlertStatus;
}
