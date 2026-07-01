import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { MessagePatterns } from 'src/messaging/messaging.constants';
import { SitesService } from 'src/modules/sites/sites.service';
import { AlertsService } from 'src/modules/alerts/alerts.service';
import { RealtimeGateway } from 'src/modules/realtime/realtime.gateway';
import { AlertSeverity, RiskLevel } from 'src/common/enums';

interface TelemetryIngestedMsg {
  deviceId: string;
  organizationId: string;
  siteId?: string | null;
  count: number;
}

interface AlertDispatchMsg {
  alertId: string;
  organizationId: string;
  siteId?: string | null;
  severity: AlertSeverity;
  hazardType: string;
  title: string;
}

/**
 * RabbitMQ consumer. Runs inside the dedicated worker process (worker.ts).
 *
 * Responsibilities (off the HTTP request path):
 *  - telemetry.ingested  -> recompute site risk score, analytics fan-out
 *  - alert.dispatch       -> multi-channel notification + realtime broadcast
 *
 * Manual ack is used so failed messages can be re-queued (at-least-once).
 */
@Controller()
export class WorkerController {
  private readonly logger = new Logger(WorkerController.name);

  constructor(
    private readonly sites: SitesService,
    private readonly alerts: AlertsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  @EventPattern(MessagePatterns.TELEMETRY_INGESTED)
  async onTelemetryIngested(@Payload() msg: TelemetryIngestedMsg, @Ctx() ctx: RmqContext) {
    const channel = ctx.getChannelRef();
    const originalMsg = ctx.getMessage();
    try {
      if (msg.siteId) {
        // Recompute the aggregate live risk level for the site from open alerts.
        const summary = await this.alerts.summary(msg.organizationId, msg.siteId);
        const { level, score } = this.deriveRisk(summary.bySeverity);
        await this.sites.setRiskLevel(msg.siteId, level, score);
        this.realtime.emitDevicePosition(msg.organizationId, {
          deviceId: msg.deviceId,
          siteId: msg.siteId,
          riskLevel: level,
        });
      }
      channel.ack(originalMsg);
    } catch (err) {
      this.logger.error(`telemetry.ingested failed: ${(err as Error).message}`);
      // Nack without requeue-loop storm; dead-letter handling would go here.
      channel.nack(originalMsg, false, false);
    }
  }

  @EventPattern(MessagePatterns.ALERT_DISPATCH)
  async onAlertDispatch(@Payload() msg: AlertDispatchMsg, @Ctx() ctx: RmqContext) {
    const channel = ctx.getChannelRef();
    const originalMsg = ctx.getMessage();
    try {
      // Broadcast to dashboards in real time.
      this.realtime.emitAlert(msg.organizationId, msg.siteId, msg);

      // TODO: integrate real push/SMS/email/webhook providers here.
      this.logger.log(
        `Dispatching ${msg.severity} alert "${msg.title}" (${msg.hazardType}) to org=${msg.organizationId}`,
      );
      channel.ack(originalMsg);
    } catch (err) {
      this.logger.error(`alert.dispatch failed: ${(err as Error).message}`);
      channel.nack(originalMsg, false, false);
    }
  }

  /** Map open alert severity counts to a site risk level + numeric score. */
  private deriveRisk(bySeverity: Record<AlertSeverity, number>): {
    level: RiskLevel;
    score: number;
  } {
    const weights: Record<AlertSeverity, number> = {
      [AlertSeverity.INFO]: 1,
      [AlertSeverity.LOW]: 2,
      [AlertSeverity.MEDIUM]: 5,
      [AlertSeverity.HIGH]: 10,
      [AlertSeverity.CRITICAL]: 25,
    };
    const score = Object.entries(bySeverity).reduce(
      (acc, [sev, count]) => acc + weights[sev as AlertSeverity] * count,
      0,
    );
    let level = RiskLevel.LOW;
    if (bySeverity[AlertSeverity.CRITICAL] > 0 || score >= 50) level = RiskLevel.CRITICAL;
    else if (bySeverity[AlertSeverity.HIGH] > 0 || score >= 20) level = RiskLevel.HIGH;
    else if (score >= 5) level = RiskLevel.MEDIUM;
    return { level, score };
  }
}
