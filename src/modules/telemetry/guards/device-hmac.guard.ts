import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { Request } from 'express';
import { AppConfig } from 'src/config/configuration';

/**
 * Authenticates IoT device telemetry submissions using HMAC-SHA256.
 *
 * Devices sign the raw JSON body with a shared secret and send:
 *   x-device-id:        <serial number>
 *   x-signature:        hex HMAC-SHA256 of `${timestamp}.${rawBody}`
 *   x-timestamp:        unix ms (rejected if skew > 5 min -> replay protection)
 *
 * This keeps the high-frequency ingest path off the JWT/user auth flow while
 * still guaranteeing payload authenticity and integrity.
 */
@Injectable()
export class DeviceHmacGuard implements CanActivate {
  private static readonly MAX_SKEW_MS = 5 * 60 * 1000;

  constructor(private readonly config: ConfigService<AppConfig, true>) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request & { rawBody?: Buffer }>();
    const deviceId = req.header('x-device-id');
    const signature = req.header('x-signature');
    const timestamp = req.header('x-timestamp');

    if (!deviceId || !signature || !timestamp) {
      throw new UnauthorizedException('Missing device authentication headers');
    }

    const ts = Number(timestamp);
    if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > DeviceHmacGuard.MAX_SKEW_MS) {
      throw new UnauthorizedException('Timestamp expired or invalid (replay protection)');
    }

    const secret = this.config.get('device', { infer: true }).hmacSecret;
    const rawBody = req.rawBody?.toString('utf8') ?? JSON.stringify(req.body ?? {});
    const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');

    const sigBuf = Buffer.from(signature, 'hex');
    const expBuf = Buffer.from(expected, 'hex');
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      throw new UnauthorizedException('Invalid device signature');
    }

    // Attach device id for downstream handlers.
    (req as any).deviceSerial = deviceId;
    return true;
  }
}
