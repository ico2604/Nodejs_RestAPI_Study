import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Real-time gateway. The worker / alert engine broadcasts alerts and live
 * device positions to dashboards subscribed to an organization/site room.
 */
@WebSocketGateway({ cors: { origin: '*' }, namespace: '/realtime' })
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    const org = client.handshake.query.organizationId as string;
    const site = client.handshake.query.siteId as string;
    if (org) client.join(`org:${org}`);
    if (site) client.join(`site:${site}`);
    this.logger.debug(`Client ${client.id} connected (org=${org}, site=${site})`);
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Client ${client.id} disconnected`);
  }

  emitAlert(organizationId: string, siteId: string | null | undefined, alert: unknown) {
    this.server.to(`org:${organizationId}`).emit('alert', alert);
    if (siteId) this.server.to(`site:${siteId}`).emit('alert', alert);
  }

  emitDevicePosition(organizationId: string, position: unknown) {
    this.server.to(`org:${organizationId}`).emit('device:position', position);
  }
}
