import { ActorType, NotificationChannel, NotificationStatus } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationEngineService } from './notification-engine.service';
import { NotificationTemplateService } from './notification-template.service';
import { RuntimeSettingsService } from './runtime-settings.service';

describe('NotificationEngineService', () => {
  function harness(options: { enabled?: boolean; template?: boolean } = {}) {
    const prisma = {
      notification: {
        create: jest.fn().mockResolvedValue({ id: 'notification-1' }),
        update: jest.fn().mockResolvedValue({ id: 'notification-1' }),
      },
      notificationAttempt: { update: jest.fn().mockResolvedValue({ id: 'attempt-1' }) },
      $transaction: jest.fn().mockImplementation(async (operations: Array<Promise<unknown>>) => Promise.all(operations)),
    } as unknown as PrismaService;
    const templates = {
      resolve: jest.fn().mockResolvedValue(
        options.template === false
          ? null
          : { event: 'BOOKING_CREATED', channel: NotificationChannel.IN_APP, title: 'Booking {{reference}}', body: 'Created', active: true },
      ),
      render: jest.fn().mockReturnValue({ title: 'Booking WHYX-SR-1', body: 'Created' }),
    } as unknown as NotificationTemplateService;
    const settings = {
      channelEnabled: jest.fn().mockResolvedValue(options.enabled !== false),
    } as unknown as RuntimeSettingsService;
    return { service: new NotificationEngineService(prisma, templates, settings), prisma: prisma as any };
  }

  const input = {
    recipientId: 'customer-1',
    customerId: 'customer-1',
    actorType: ActorType.CUSTOMER,
    event: 'BOOKING_CREATED',
    channel: NotificationChannel.IN_APP,
    variables: { reference: 'WHYX-SR-1' },
  };

  it('records an in-app notification and its successful provider attempt', async () => {
    const { service, prisma } = harness();
    await expect(service.queue(input)).resolves.toEqual({ id: 'notification-1', status: NotificationStatus.SENT });
    expect(prisma.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        event: 'BOOKING_CREATED',
        title: 'Booking WHYX-SR-1',
        attempts: { create: expect.objectContaining({ provider: 'whyx-in-app' }) },
      }),
    });
    expect(prisma.notificationAttempt.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: NotificationStatus.SENT }) }),
    );
  });

  it('records external delivery as honestly queued until a provider is configured', async () => {
    const { service } = harness();
    await expect(service.queue({ ...input, channel: NotificationChannel.EMAIL })).resolves.toEqual({
      id: 'notification-1',
      status: NotificationStatus.QUEUED,
    });
  });

  it('does no work when the channel or template is disabled', async () => {
    const channelOff = harness({ enabled: false });
    await expect(channelOff.service.queue(input)).resolves.toBeNull();
    expect(channelOff.prisma.notification.create).not.toHaveBeenCalled();
    const noTemplate = harness({ template: false });
    await expect(noTemplate.service.queue(input)).resolves.toBeNull();
    expect(noTemplate.prisma.notification.create).not.toHaveBeenCalled();
  });

  it('never propagates a notification persistence failure into the business workflow', async () => {
    const { service, prisma } = harness();
    prisma.notification.create.mockRejectedValue(new Error('database unavailable'));
    await expect(service.queue(input)).resolves.toBeNull();
  });
});
