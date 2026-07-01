import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { Public } from 'src/common/decorators';
import { TelemetryService } from './telemetry.service';
import { IngestTelemetryDto, QueryTelemetryDto } from './dto/telemetry.dto';
import { DeviceHmacGuard } from './guards/device-hmac.guard';

@ApiTags('telemetry')
@Controller('telemetry')
export class TelemetryController {
  constructor(private readonly service: TelemetryService) {}

  @Public()
  @UseGuards(DeviceHmacGuard)
  @Post('ingest')
  @Throttle({ default: { limit: 1000, ttl: 60000 } })
  @ApiOperation({ summary: 'Ingest telemetry batch (HMAC device auth)' })
  ingest(@Req() req: Request & { deviceSerial: string }, @Body() dto: IngestTelemetryDto) {
    return this.service.ingest(req.deviceSerial, dto);
  }

  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'Query historical telemetry (paginated)' })
  findAll(@Query() query: QueryTelemetryDto) {
    return this.service.findAll(query);
  }

  @ApiBearerAuth()
  @Get('device/:deviceId/latest')
  @ApiOperation({ summary: 'Latest readings for a device' })
  latest(@Param('deviceId', ParseUUIDPipe) deviceId: string) {
    return this.service.latestForDevice(deviceId);
  }
}
