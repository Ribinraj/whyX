import { ConflictException, NotFoundException } from '@nestjs/common';
import { NotificationChannel } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationTemplateService } from './notification-template.service';

describe('NotificationTemplateService', () => {
  const value = {
    event: 'BOOKING_CREATED',
    channel: NotificationChannel.IN_APP,
    title: 'Booking {{booking_reference}}',
    body: 'Scheduled for {{scheduled_at}}.',
    active: true,
  };

  function harness(existing: Record<string, unknown> | null = null) {
    const record = {
      id: 'setting-1',
      key: 'notification.template.BOOKING_CREATED.IN_APP',
      value,
      description: 'Template',
      public: false,
      createdAt: new Date('2026-08-13T06:00:00.000Z'),
      updatedAt: new Date('2026-08-13T06:00:00.000Z'),
    };
    const prisma = {
      systemSetting: {
        findMany: jest.fn().mockResolvedValue(existing ? [existing] : [record]),
        findUnique: jest.fn().mockResolvedValue(existing),
        findFirst: jest.fn().mockResolvedValue(existing ?? record),
        create: jest.fn().mockResolvedValue(record),
        update: jest.fn().mockImplementation(async ({ data }: { data: { value: unknown } }) => ({ ...record, value: data.value })),
      },
      auditLog: { create: jest.fn().mockResolvedValue({ id: 'audit-1' }) },
    } as unknown as PrismaService;
    return { service: new NotificationTemplateService(prisma), prisma: prisma as any, record };
  }

  it('lists persisted templates and renders declared variables without inventing missing values', async () => {
    const { service } = harness();
    await expect(service.list()).resolves.toEqual([expect.objectContaining({ id: 'setting-1', ...value })]);
    expect(service.render(value, { booking_reference: 'WHYX-SR-1' })).toEqual({
      title: 'Booking WHYX-SR-1',
      body: 'Scheduled for {{scheduled_at}}.',
    });
  });

  it('rejects duplicate event-channel templates', async () => {
    const { service } = harness({ value });
    await expect(service.create('admin-1', value)).rejects.toBeInstanceOf(ConflictException);
  });

  it('updates and deactivates templates with audit records', async () => {
    const { service, prisma } = harness();
    await expect(service.update('admin-1', 'setting-1', { title: 'Updated' })).resolves.toMatchObject({
      title: 'Updated',
    });
    await expect(service.deactivate('admin-1', 'setting-1')).resolves.toEqual({ deactivated: true });
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(2);
  });

  it('keeps inactive or missing templates unavailable to the notification engine', async () => {
    const inactive = { id: 'setting-1', value: { ...value, active: false } };
    const { service } = harness(inactive);
    await expect(service.resolve(value.event, value.channel)).resolves.toBeNull();
    const missing = harness();
    missing.prisma.systemSetting.findFirst.mockResolvedValue(null);
    await expect(missing.service.update('admin-1', 'missing', { title: 'No' })).rejects.toBeInstanceOf(NotFoundException);
  });
});
