import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationChannel, Prisma } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificationTemplateDto, UpdateNotificationTemplateDto } from './notification-template.dto';

const TEMPLATE_PREFIX = 'notification.template.';

interface TemplateValue {
  event: string;
  channel: NotificationChannel;
  title: string;
  body: string;
  active: boolean;
}

@Injectable()
export class NotificationTemplateService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const records = await this.prisma.systemSetting.findMany({
      where: { key: { startsWith: TEMPLATE_PREFIX } },
      orderBy: { key: 'asc' },
    });
    return records.flatMap((record) => {
      const value = this.value(record.value);
      return value ? [{ id: record.id, ...value, createdAt: record.createdAt, updatedAt: record.updatedAt }] : [];
    });
  }

  async create(actorId: string, dto: CreateNotificationTemplateDto) {
    const key = this.key(dto.event, dto.channel);
    const existing = await this.prisma.systemSetting.findUnique({ where: { key } });
    if (existing) {
      throw new ConflictException({
        code: 'NOTIFICATION_TEMPLATE_EXISTS',
        message: 'A template already exists for this event and channel.',
      });
    }
    const record = await this.prisma.systemSetting.create({
      data: {
        key,
        value: this.json(dto),
        description: `Notification template for ${dto.event} on ${dto.channel}.`,
      },
    });
    await this.audit(actorId, 'NOTIFICATION_TEMPLATE_CREATED', record.id, undefined, record);
    return this.view(record);
  }

  async update(actorId: string, id: string, dto: UpdateNotificationTemplateDto) {
    const previous = await this.require(id);
    const previousValue = this.value(previous.value)!;
    const updatedValue = { ...previousValue, ...dto };
    const updated = await this.prisma.systemSetting.update({
      where: { id },
      data: { value: this.json(updatedValue) },
    });
    await this.audit(actorId, 'NOTIFICATION_TEMPLATE_UPDATED', id, previous, updated);
    return this.view(updated);
  }

  async deactivate(actorId: string, id: string) {
    const previous = await this.require(id);
    const value = this.value(previous.value)!;
    const updated = await this.prisma.systemSetting.update({
      where: { id },
      data: { value: this.json({ ...value, active: false }) },
    });
    await this.audit(actorId, 'NOTIFICATION_TEMPLATE_DEACTIVATED', id, previous, updated);
    return { deactivated: true };
  }

  async resolve(event: string, channel: NotificationChannel): Promise<TemplateValue | null> {
    const record = await this.prisma.systemSetting.findUnique({ where: { key: this.key(event, channel) } });
    const value = this.value(record?.value);
    return value?.active ? value : null;
  }

  render(template: Pick<TemplateValue, 'title' | 'body'>, variables: Record<string, string | number>) {
    const replace = (text: string) =>
      text.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (token, key: string) =>
        Object.prototype.hasOwnProperty.call(variables, key) ? String(variables[key]) : token,
      );
    return { title: replace(template.title), body: replace(template.body) };
  }

  private async require(id: string) {
    const record = await this.prisma.systemSetting.findFirst({
      where: { id, key: { startsWith: TEMPLATE_PREFIX } },
    });
    if (!record || !this.value(record.value)) {
      throw new NotFoundException({
        code: 'NOTIFICATION_TEMPLATE_NOT_FOUND',
        message: 'Notification template not found.',
      });
    }
    return record;
  }

  private view(record: { id: string; value: Prisma.JsonValue; createdAt: Date; updatedAt: Date }) {
    return { id: record.id, ...this.value(record.value)!, createdAt: record.createdAt, updatedAt: record.updatedAt };
  }

  private value(input: Prisma.JsonValue | undefined): TemplateValue | null {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
    const event = input.event;
    const channel = input.channel;
    const title = input.title;
    const body = input.body;
    const active = input.active;
    if (
      typeof event !== 'string' ||
      !Object.values(NotificationChannel).includes(channel as NotificationChannel) ||
      typeof title !== 'string' ||
      typeof body !== 'string' ||
      typeof active !== 'boolean'
    ) return null;
    return { event, channel: channel as NotificationChannel, title, body, active };
  }

  private key(event: string, channel: NotificationChannel): string {
    return `${TEMPLATE_PREFIX}${event.trim().toUpperCase()}.${channel}`;
  }

  private json(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }

  private audit(userId: string, action: string, entityId: string, previousValue?: unknown, newValue?: unknown) {
    return this.prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType: 'NotificationTemplate',
        entityId,
        previousValue: previousValue === undefined ? undefined : this.json(previousValue),
        newValue: newValue === undefined ? undefined : this.json(newValue),
      },
    });
  }
}
