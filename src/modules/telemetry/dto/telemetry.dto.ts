import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { TelemetryType } from 'src/common/enums';
import { PaginationQueryDto } from 'src/common/dto/pagination.dto';

/** A single telemetry reading emitted by a device. */
export class TelemetryReadingDto {
  @ApiProperty({ enum: TelemetryType })
  @IsEnum(TelemetryType)
  type: TelemetryType;

  @ApiProperty({ description: 'Arbitrary reading payload', example: { ppm: 55, gas: 'CO' } })
  @IsObject()
  payload: Record<string, unknown>;

  @ApiPropertyOptional({ description: 'Primary numeric value for threshold checks' })
  @IsOptional()
  @IsNumber()
  value?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(20)
  unit?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @ApiProperty({ description: 'Device-side ISO timestamp' })
  @IsDateString()
  recordedAt: string;
}

/** Batch ingest DTO - devices can send multiple readings at once. */
export class IngestTelemetryDto {
  @ApiProperty({ type: [TelemetryReadingDto], maxItems: 500 })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => TelemetryReadingDto)
  readings: TelemetryReadingDto[];
}

export class QueryTelemetryDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiPropertyOptional({ enum: TelemetryType })
  @IsOptional()
  @IsEnum(TelemetryType)
  type?: TelemetryType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  to?: string;
}
