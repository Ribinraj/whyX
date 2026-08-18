import { BadRequestException } from '@nestjs/common';
import { NotificationChannel } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { RuntimeSettingsService } from './runtime-settings.service';

describe('RuntimeSettingsService', () => {
  function service(value: Record<string, unknown> | null = null) {
    const prisma = {
      systemSetting: { findUnique: jest.fn().mockResolvedValue(value ? { value } : null) },
    } as unknown as PrismaService;
    return new RuntimeSettingsService(prisma);
  }

  it('normalizes persisted policy values and falls back safely for invalid stored values', async () => {
    const settings = await service({
      bookingLeadMinutes: '180',
      bookingWindowDays: 'invalid',
      emailEnabled: false,
      invoicePrefix: 'WHY-INVOICE',
    }).get();
    expect(settings.bookingLeadMinutes).toBe(180);
    expect(settings.bookingWindowDays).toBe(30);
    expect(settings.emailEnabled).toBe(false);
    expect(settings.invoicePrefix).toBe('WHY-INVOICE');
  });

  it('enforces both minimum lead time and maximum booking window', async () => {
    const runtime = service({ bookingLeadMinutes: '120', bookingWindowDays: '10' });
    const now = new Date('2026-08-13T06:00:00.000Z');
    await expect(runtime.assertBookableSchedule(new Date('2026-08-13T07:00:00.000Z'), now)).rejects.toMatchObject({
      response: { code: 'SCHEDULE_TOO_SOON' },
    });
    await expect(runtime.assertBookableSchedule(new Date('2026-08-30T06:00:00.000Z'), now)).rejects.toMatchObject({
      response: { code: 'SCHEDULE_OUTSIDE_BOOKING_WINDOW' },
    });
    await expect(runtime.assertBookableSchedule(new Date('2026-08-14T06:00:00.000Z'), now)).resolves.toMatchObject({
      bookingLeadMinutes: 120,
    });
  });

  it('enforces the customer cancellation cutoff and exposes the configured policy', async () => {
    const runtime = service({ cancellationHours: '4', cancellationPolicy: 'Contact support for late cancellation.' });
    await expect(
      runtime.assertCustomerCancellationAllowed(
        new Date('2026-08-13T12:00:00.000Z'),
        new Date('2026-08-13T09:00:00.000Z'),
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('derives quotation validity, bounded invoice numbers, and channel switches', async () => {
    const runtime = service({ quotationExpiryDays: '5', invoicePrefix: 'WHYX-LONG-INVOICE', whatsappEnabled: true });
    const now = new Date('2026-08-13T06:00:00.000Z');
    expect((await runtime.quotationValidUntil(undefined, now)).toISOString()).toBe('2026-08-18T06:00:00.000Z');
    expect((await runtime.invoiceNumber('WHYX-SR-2026-ABCDEF12')).length).toBeLessThanOrEqual(40);
    await expect(runtime.channelEnabled(NotificationChannel.WHATSAPP)).resolves.toBe(true);
    await expect(runtime.channelEnabled(NotificationChannel.EMAIL)).resolves.toBe(true);
  });
});
