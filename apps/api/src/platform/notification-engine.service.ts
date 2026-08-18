import { Injectable } from '@nestjs/common';
import {
  ActorType,
  NotificationChannel,
  NotificationStatus,
  Prisma,
} from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationTemplateService } from './notification-template.service';
import { RuntimeSettingsService } from './runtime-settings.service';

export interface NotificationTransportResult {
  status: NotificationStatus;
  providerMessageId?: string;
  metadata?: Prisma.InputJsonObject;
}

export interface NotificationTransport {
  readonly provider: string;
  deliver(input: { recipientId: string; title: string; body: string }): Promise<NotificationTransportResult>;
}

class InAppNotificationTransport implements NotificationTransport {
  readonly provider = 'whyx-in-app';

  async deliver(): Promise<NotificationTransportResult> {
    return { status: NotificationStatus.SENT, metadata: { mode: 'local' } };
  }
}

class DeferredExternalTransport implements NotificationTransport {
  constructor(readonly provider: string) {}

  async deliver(): Promise<NotificationTransportResult> {
    return { status: NotificationStatus.QUEUED, metadata: { mode: 'provider_not_configured' } };
  }
}

export interface QueueNotificationInput {
  recipientId: string;
  actorType: ActorType;
  customerId?: string;
  event: string;
  channel: NotificationChannel;
  variables?: Record<string, string | number>;
  payload?: Prisma.InputJsonObject;
}

@Injectable()
export class NotificationEngineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly templates: NotificationTemplateService,
    private readonly settings: RuntimeSettingsService,
  ) {}

  /**
   * Notification delivery is deliberately non-critical. A provider or template
   * failure returns null and never rolls back the booking/payment transaction
   * that triggered it. Persisted attempts remain available to operators.
   */
  async queue(input: QueueNotificationInput): Promise<{ id: string; status: NotificationStatus } | null> {
    try {
      if (!(await this.settings.channelEnabled(input.channel))) return null;
      const template = await this.templates.resolve(input.event, input.channel);
      if (!template) return null;
      const rendered = this.templates.render(template, input.variables ?? {});
      const transport = this.transport(input.channel);
      const notification = await this.prisma.notification.create({
        data: {
          customerId: input.customerId,
          recipientId: input.recipientId,
          actorType: input.actorType,
          event: input.event,
          channel: input.channel,
          title: rendered.title,
          body: rendered.body,
          payload: input.payload,
          status: NotificationStatus.QUEUED,
          attempts: {
            create: {
              attemptNumber: 1,
              provider: transport.provider,
              status: NotificationStatus.QUEUED,
            },
          },
        },
      });
      try {
        const result = await transport.deliver({
          recipientId: input.recipientId,
          title: rendered.title,
          body: rendered.body,
        });
        const completedAt = result.status === NotificationStatus.SENT ? new Date() : null;
        await this.prisma.$transaction([
          this.prisma.notificationAttempt.update({
            where: {
              notificationId_attemptNumber: { notificationId: notification.id, attemptNumber: 1 },
            },
            data: {
              status: result.status,
              providerMessageId: result.providerMessageId,
              metadata: result.metadata,
              completedAt,
            },
          }),
          this.prisma.notification.update({
            where: { id: notification.id },
            data: {
              status: result.status,
              sentAt: result.status === NotificationStatus.SENT ? completedAt : undefined,
            },
          }),
        ]);
        return { id: notification.id, status: result.status };
      } catch (providerError) {
        const message = providerError instanceof Error ? providerError.message.slice(0, 1000) : 'Provider delivery failed.';
        await this.prisma.$transaction([
          this.prisma.notificationAttempt.update({
            where: {
              notificationId_attemptNumber: { notificationId: notification.id, attemptNumber: 1 },
            },
            data: { status: NotificationStatus.FAILED, error: message, completedAt: new Date() },
          }),
          this.prisma.notification.update({
            where: { id: notification.id },
            data: { status: NotificationStatus.FAILED, error: message },
          }),
        ]);
        return { id: notification.id, status: NotificationStatus.FAILED };
      }
    } catch {
      return null;
    }
  }

  private transport(channel: NotificationChannel): NotificationTransport {
    if (channel === NotificationChannel.IN_APP) return new InAppNotificationTransport();
    return new DeferredExternalTransport(`deferred-${channel.toLowerCase()}`);
  }
}
