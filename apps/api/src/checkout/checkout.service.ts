import { BadRequestException, ConflictException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  ActorType,
  CartStatus,
  PaymentMethod,
  PaymentStatus,
  NotificationChannel,
  Prisma,
  ServiceRequestSource,
  ServiceRequestStatus,
} from '../../generated/prisma';
import { randomBytes } from 'crypto';
import { AuthPrincipal } from '../common/types/auth-principal';
import { CartService } from '../cart/cart.service';
import { environment } from '../config/env';
import { PaymentsService } from '../payments/payments.service';
import { RuntimeSettingsService } from '../platform/runtime-settings.service';
import { NotificationEngineService } from '../platform/notification-engine.service';
import { PrismaService } from '../prisma/prisma.service';
import { CheckoutDto } from './checkout.dto';

@Injectable()
export class CheckoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cartService: CartService,
    private readonly payments: PaymentsService,
    private readonly runtimeSettings: RuntimeSettingsService,
    @Optional() private readonly notifications?: NotificationEngineService,
  ) {}

  async preview(principal: AuthPrincipal, cartToken: string | undefined, dto: CheckoutDto) {
    const context = await this.validate(principal, cartToken, dto);
    return {
      cartToken: context.cart.token,
      address: context.address,
      scheduledStart: context.scheduledStart,
      scheduledEnd: context.scheduledEnd,
      timezone: environment().defaultTimezone,
      currency: 'INR',
      ...context.totals,
    };
  }

  async checkout(
    principal: AuthPrincipal,
    cartToken: string | undefined,
    idempotencyKey: string | undefined,
    dto: CheckoutDto,
  ) {
    this.assertCustomer(principal);
    if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 100) {
      throw new BadRequestException({
        code: 'IDEMPOTENCY_KEY_REQUIRED',
        message: 'Provide an Idempotency-Key header between 8 and 100 characters.',
      });
    }
    const existing = await this.prisma.serviceRequest.findUnique({
      where: { idempotencyKey },
      include: { items: { include: { addons: true } }, payments: true },
    });
    if (existing) {
      if (existing.customerId !== principal.subject) throw new ConflictException();
      return existing;
    }

    const context = await this.validate(principal, cartToken, dto);
    const bookingReference = this.reference('WHYX-SR');
    const paymentReference = this.reference('WHYX-PAY');
    const isCash = dto.paymentMethod === PaymentMethod.CASH;
    const intent = isCash
      ? {
          provider: 'cash',
          providerTransactionId: undefined,
          clientPayload: {
            mode: 'pay_after_service',
            notice: 'Payment remains outstanding until it is collected and reconciled.',
          },
        }
      : await this.payments.prepareIntent({
          reference: paymentReference,
          amountPaise: context.totals.grandTotalPaise,
          currency: 'INR',
          customerId: principal.subject,
        });

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const booking = await tx.serviceRequest.create({
          data: {
            reference: bookingReference,
            idempotencyKey,
            customerId: principal.subject,
            pincodeId: context.cart.pincodeId!,
            source: ServiceRequestSource.CART,
            status: isCash ? ServiceRequestStatus.AWAITING_ASSIGNMENT : ServiceRequestStatus.PAYMENT_PENDING,
            addressSnapshot: this.addressSnapshot(context.address),
            scheduledStart: context.scheduledStart,
            scheduledEnd: context.scheduledEnd,
            timezone: environment().defaultTimezone,
            subtotalPaise: context.totals.subtotalPaise,
            discountPaise: context.totals.discountPaise,
            taxPaise: context.totals.taxPaise,
            grandTotalPaise: context.totals.grandTotalPaise,
            items: {
              create: context.totals.items.map((priced) => {
                const cartItem = context.cart.items.find((item) => item.id === priced.id)!;
                return {
                  catalogueServiceId: priced.serviceId,
                  serviceName: priced.serviceName,
                  serviceCode: cartItem.service.code,
                  variantName: priced.variantName,
                  quantity: priced.quantity,
                  unitPricePaise: priced.unitPricePaise,
                  taxRateBps: priced.taxRateBps,
                  lineSubtotalPaise: priced.subtotalPaise,
                  lineTaxPaise: priced.taxPaise,
                  lineTotalPaise: priced.grandTotalPaise,
                  addons: {
                    create: priced.addOns.map((addon) => ({
                      addonName: addon.name,
                      quantity: addon.quantity * priced.quantity,
                      unitPricePaise: addon.unitPricePaise,
                      taxRateBps: addon.taxRateBps,
                      lineSubtotalPaise: addon.subtotalPaise,
                      lineTaxPaise: addon.taxPaise,
                      lineTotalPaise: addon.totalPaise,
                    })),
                  },
                };
              }),
            },
            statusHistory: {
              create: isCash
                ? [
                    {
                      fromStatus: null,
                      toStatus: ServiceRequestStatus.PAYMENT_PENDING,
                      actorType: ActorType.CUSTOMER,
                      actorId: principal.subject,
                      reason: 'Checkout submitted with pay-after-service',
                    },
                    {
                      fromStatus: ServiceRequestStatus.PAYMENT_PENDING,
                      toStatus: ServiceRequestStatus.CONFIRMED,
                      actorType: ActorType.CUSTOMER,
                      actorId: principal.subject,
                      reason: 'No advance payment required',
                    },
                    {
                      fromStatus: ServiceRequestStatus.CONFIRMED,
                      toStatus: ServiceRequestStatus.AWAITING_ASSIGNMENT,
                      actorType: ActorType.CUSTOMER,
                      actorId: principal.subject,
                      reason: 'Booking ready for assignment',
                    },
                  ]
                : {
                    fromStatus: null,
                    toStatus: ServiceRequestStatus.PAYMENT_PENDING,
                    actorType: ActorType.CUSTOMER,
                    actorId: principal.subject,
                    reason: 'Checkout submitted',
                  },
            },
          },
        });
        await tx.payment.create({
          data: {
            reference: paymentReference,
            serviceRequestId: booking.id,
            customerId: principal.subject,
            amountPaise: context.totals.grandTotalPaise,
            currency: 'INR',
            provider: intent.provider,
            providerTransactionId: intent.providerTransactionId,
            providerMetadata: intent.clientPayload as Prisma.InputJsonObject,
            method: dto.paymentMethod,
            status: isCash ? PaymentStatus.PENDING : PaymentStatus.INITIATED,
            transactions: {
              create: {
                idempotencyKey: `checkout:${idempotencyKey}`,
                fromStatus: isCash ? null : PaymentStatus.PENDING,
                toStatus: isCash ? PaymentStatus.PENDING : PaymentStatus.INITIATED,
                providerTransactionId: intent.providerTransactionId,
                amountPaise: context.totals.grandTotalPaise,
                metadata: { createdBy: 'checkout', paymentMode: isCash ? 'pay_after_service' : 'provider' },
              },
            },
          },
        });
        await tx.cart.update({ where: { id: context.cart.id }, data: { status: CartStatus.CHECKED_OUT } });
        return tx.serviceRequest.findUniqueOrThrow({
          where: { id: booking.id },
          include: { items: { include: { addons: true } }, payments: { include: { transactions: true } }, statusHistory: true },
        });
      });
      await this.notifications?.queue({
        recipientId: principal.subject,
        customerId: principal.subject,
        actorType: ActorType.CUSTOMER,
        event: 'BOOKING_CREATED',
        channel: NotificationChannel.IN_APP,
        variables: {
          booking_reference: created.reference,
          scheduled_at: created.scheduledStart.toISOString(),
        },
        payload: { bookingId: created.id },
      });
      return created;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const raced = await this.prisma.serviceRequest.findUnique({
          where: { idempotencyKey },
          include: { items: { include: { addons: true } }, payments: true },
        });
        if (raced?.customerId === principal.subject) return raced;
      }
      throw error;
    }
  }

  private async validate(principal: AuthPrincipal, cartToken: string | undefined, dto: CheckoutDto) {
    this.assertCustomer(principal);
    if (!cartToken) {
      throw new BadRequestException({ code: 'CART_TOKEN_REQUIRED', message: 'Provide the X-Cart-Token header.' });
    }
    const cart = await this.cartService.requireCheckoutCart(cartToken, principal.subject);
    const address = await this.prisma.customerAddress.findFirst({
      where: { id: dto.addressId, customerId: principal.subject, deletedAt: null },
    });
    if (!address) throw new NotFoundException({ code: 'ADDRESS_NOT_FOUND', message: 'Address not found.' });
    if (address.pincode !== cart.pincode?.code) {
      throw new BadRequestException({
        code: 'ADDRESS_PINCODE_MISMATCH',
        message: 'The selected address is outside the cart service pincode.',
      });
    }
    const scheduledStart = new Date(dto.scheduledStart);
    await this.runtimeSettings.assertBookableSchedule(scheduledStart);
    const durationMinutes = cart.items.reduce(
      (sum, item) =>
        sum +
        (item.variant?.estimatedDurationMinutes ?? item.service.estimatedDurationMinutes) * item.quantity +
        item.addons.reduce(
          (addonSum, selection) =>
            addonSum + selection.addon.estimatedAdditionalDurationMinutes * selection.quantity * item.quantity,
          0,
        ),
      0,
    );
    const scheduledEnd = new Date(scheduledStart.getTime() + durationMinutes * 60_000);
    const totals = this.cartService.calculate(cart);
    return { cart, address, scheduledStart, scheduledEnd, totals };
  }

  private assertCustomer(principal: AuthPrincipal): void {
    if (principal.actorType !== ActorType.CUSTOMER) {
      throw new BadRequestException({ code: 'CUSTOMER_ACCOUNT_REQUIRED', message: 'Checkout requires a customer account.' });
    }
  }

  private addressSnapshot(address: {
    label: string;
    recipientName: string;
    mobile: string;
    houseBuilding: string;
    street: string | null;
    landmark: string | null;
    locality: string;
    city: string;
    state: string;
    pincode: string;
    latitude: Prisma.Decimal | null;
    longitude: Prisma.Decimal | null;
  }): Prisma.InputJsonObject {
    return {
      label: address.label,
      recipientName: address.recipientName,
      mobile: address.mobile,
      houseBuilding: address.houseBuilding,
      street: address.street,
      landmark: address.landmark,
      locality: address.locality,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      latitude: address.latitude?.toNumber() ?? null,
      longitude: address.longitude?.toNumber() ?? null,
    };
  }

  private reference(prefix: string): string {
    return `${prefix}-${new Date().getUTCFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  }
}
