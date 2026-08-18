import { BadRequestException, Injectable } from '@nestjs/common';
import { NotificationChannel, Prisma } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export const PUBLIC_SETTINGS_KEY = 'admin.public-settings';

export const publicSettingsDefaults = {
  companyName: 'WhyX Home Services',
  supportPhone: '+91 77568 73424',
  supportEmail: 'support@whyx.in',
  gstNumber: '',
  slotDuration: '120',
  bookingLeadMinutes: '90',
  bookingWindowDays: '30',
  cancellationHours: '4',
  quotationExpiryDays: '7',
  inAppEnabled: true,
  emailEnabled: true,
  smsEnabled: true,
  whatsappEnabled: false,
  pushEnabled: true,
  invoicePrefix: 'WHYX-INV',
  cancellationPolicy:
    'Cancellation eligibility and refund amounts are evaluated from the booking service, schedule and payment state. Manual overrides require a reason and audit log.',
} as const;

export interface RuntimeSettings {
  companyName: string;
  supportPhone: string;
  supportEmail: string;
  gstNumber: string;
  slotDurationMinutes: number;
  bookingLeadMinutes: number;
  bookingWindowDays: number;
  cancellationHours: number;
  quotationExpiryDays: number;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  pushEnabled: boolean;
  invoicePrefix: string;
  cancellationPolicy: string;
}

@Injectable()
export class RuntimeSettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<RuntimeSettings> {
    const stored = await this.prisma.systemSetting.findUnique({ where: { key: PUBLIC_SETTINGS_KEY } });
    const value = this.object(stored?.value);
    return {
      companyName: this.string(value.companyName, publicSettingsDefaults.companyName),
      supportPhone: this.string(value.supportPhone, publicSettingsDefaults.supportPhone),
      supportEmail: this.string(value.supportEmail, publicSettingsDefaults.supportEmail),
      gstNumber: this.string(value.gstNumber, publicSettingsDefaults.gstNumber),
      slotDurationMinutes: this.integer(value.slotDuration, Number(publicSettingsDefaults.slotDuration), 15, 1440),
      bookingLeadMinutes: this.integer(
        value.bookingLeadMinutes,
        Number(publicSettingsDefaults.bookingLeadMinutes),
        0,
        10080,
      ),
      bookingWindowDays: this.integer(
        value.bookingWindowDays,
        Number(publicSettingsDefaults.bookingWindowDays),
        1,
        365,
      ),
      cancellationHours: this.integer(
        value.cancellationHours,
        Number(publicSettingsDefaults.cancellationHours),
        0,
        720,
      ),
      quotationExpiryDays: this.integer(
        value.quotationExpiryDays,
        Number(publicSettingsDefaults.quotationExpiryDays),
        1,
        365,
      ),
      inAppEnabled: this.boolean(value.inAppEnabled, publicSettingsDefaults.inAppEnabled),
      emailEnabled: this.boolean(value.emailEnabled, publicSettingsDefaults.emailEnabled),
      smsEnabled: this.boolean(value.smsEnabled, publicSettingsDefaults.smsEnabled),
      whatsappEnabled: this.boolean(value.whatsappEnabled, publicSettingsDefaults.whatsappEnabled),
      pushEnabled: this.boolean(value.pushEnabled, publicSettingsDefaults.pushEnabled),
      invoicePrefix: this.string(value.invoicePrefix, publicSettingsDefaults.invoicePrefix),
      cancellationPolicy: this.string(value.cancellationPolicy, publicSettingsDefaults.cancellationPolicy),
    };
  }

  async assertBookableSchedule(scheduledStart: Date, now = new Date()): Promise<RuntimeSettings> {
    const settings = await this.get();
    const startMs = scheduledStart.getTime();
    if (!Number.isFinite(startMs)) {
      throw new BadRequestException({ code: 'INVALID_SCHEDULE', message: 'Provide a valid service time.' });
    }
    const minimumMs = now.getTime() + settings.bookingLeadMinutes * 60_000;
    if (startMs < minimumMs) {
      throw new BadRequestException({
        code: 'SCHEDULE_TOO_SOON',
        message: `Choose a service time at least ${settings.bookingLeadMinutes} minutes from now.`,
        details: { bookingLeadMinutes: settings.bookingLeadMinutes },
      });
    }
    const maximumMs = now.getTime() + settings.bookingWindowDays * 86_400_000;
    if (startMs > maximumMs) {
      throw new BadRequestException({
        code: 'SCHEDULE_OUTSIDE_BOOKING_WINDOW',
        message: `Choose a service time within ${settings.bookingWindowDays} days.`,
        details: { bookingWindowDays: settings.bookingWindowDays },
      });
    }
    return settings;
  }

  async assertCustomerCancellationAllowed(scheduledStart: Date | null, now = new Date()): Promise<void> {
    if (!scheduledStart) return;
    const settings = await this.get();
    const cutoffMs = scheduledStart.getTime() - settings.cancellationHours * 3_600_000;
    if (now.getTime() > cutoffMs) {
      throw new BadRequestException({
        code: 'CANCELLATION_CUTOFF_PASSED',
        message: settings.cancellationPolicy,
        details: { cancellationHours: settings.cancellationHours },
      });
    }
  }

  async quotationValidUntil(candidate?: string, now = new Date()): Promise<Date> {
    const settings = await this.get();
    const validUntil = candidate
      ? new Date(candidate)
      : new Date(now.getTime() + settings.quotationExpiryDays * 86_400_000);
    if (!Number.isFinite(validUntil.getTime()) || validUntil <= now) {
      throw new BadRequestException({
        code: 'INVALID_QUOTATION_EXPIRY',
        message: 'Quotation validity must end in the future.',
      });
    }
    return validUntil;
  }

  async invoiceNumber(bookingReference: string): Promise<string> {
    const { invoicePrefix } = await this.get();
    const suffix = bookingReference.replace(/^WHYX-SR-/, '');
    const availablePrefixLength = Math.max(2, 40 - suffix.length - 1);
    return `${invoicePrefix.slice(0, availablePrefixLength)}-${suffix}`;
  }

  async channelEnabled(channel: NotificationChannel): Promise<boolean> {
    const settings = await this.get();
    const enabled: Record<NotificationChannel, boolean> = {
      [NotificationChannel.IN_APP]: settings.inAppEnabled,
      [NotificationChannel.EMAIL]: settings.emailEnabled,
      [NotificationChannel.SMS]: settings.smsEnabled,
      [NotificationChannel.WHATSAPP]: settings.whatsappEnabled,
      [NotificationChannel.PUSH]: settings.pushEnabled,
    };
    return enabled[channel];
  }

  private object(value: Prisma.JsonValue | undefined): Prisma.JsonObject {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }

  private integer(value: Prisma.JsonValue | undefined, fallback: number, minimum: number, maximum: number): number {
    const parsed = typeof value === 'number' || typeof value === 'string' ? Number(value) : Number.NaN;
    return Number.isInteger(parsed) && parsed >= minimum && parsed <= maximum ? parsed : fallback;
  }

  private string(value: Prisma.JsonValue | undefined, fallback: string): string {
    return typeof value === 'string' && value.trim() ? value.trim() : fallback;
  }

  private boolean(value: Prisma.JsonValue | undefined, fallback: boolean): boolean {
    return typeof value === 'boolean' ? value : fallback;
  }
}
