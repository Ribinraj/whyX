import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ActorType, PaymentStatus, Prisma, ServiceRequestStatus, SystemRole } from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { environment } from '../config/env';
import { BookingsService } from '../bookings/bookings.service';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentProvider, PAYMENT_PROVIDER } from './payment-provider';
import { PaymentStateMachine } from './payment-state-machine';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stateMachine: PaymentStateMachine,
    private readonly bookings: BookingsService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
  ) {}

  async prepareIntent(input: { reference: string; amountPaise: number; currency: string; customerId: string }) {
    return this.provider.createIntent(input);
  }

  async detail(principal: AuthPrincipal, idOrReference: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { OR: [{ id: idOrReference }, { reference: idOrReference }] },
      include: { transactions: { orderBy: { createdAt: 'asc' } }, refunds: true, serviceRequest: { select: { reference: true } } },
    });
    if (!payment) throw new NotFoundException({ code: 'PAYMENT_NOT_FOUND', message: 'Payment not found.' });
    this.assertCanView(principal, payment.customerId);
    return payment;
  }

  async developmentTransition(
    principal: AuthPrincipal,
    paymentId: string,
    to: PaymentStatus,
    idempotencyKey: string | undefined,
  ) {
    if (environment().appEnv !== 'development' || (process.env.PAYMENT_PROVIDER ?? 'development') !== 'development') {
      throw new NotFoundException({ code: 'DEVELOPMENT_PROVIDER_DISABLED', message: 'Development payment actions are disabled.' });
    }
    if (!idempotencyKey || idempotencyKey.length < 8) {
      throw new BadRequestException({ code: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Provide an Idempotency-Key header of at least 8 characters.' });
    }
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new NotFoundException({ code: 'PAYMENT_NOT_FOUND', message: 'Payment not found.' });
    this.assertCanView(principal, payment.customerId);
    if (
      principal.actorType === ActorType.SYSTEM_USER &&
      !principal.roles.includes(SystemRole.SUPER_ADMIN) &&
      principal.permissions !== undefined &&
      !principal.permissions.includes('payments.manage')
    ) {
      throw new ForbiddenException({
        code: 'INSUFFICIENT_PERMISSIONS',
        message: 'Payment management permission is required.',
      });
    }
    const existing = await this.prisma.paymentTransaction.findUnique({ where: { idempotencyKey } });
    if (existing) return this.detail(principal, paymentId);

    return this.prisma.$transaction(async (tx) => {
      const current = await tx.payment.findUniqueOrThrow({ where: { id: payment.id } });
      this.stateMachine.assertTransition(current.status, to);
      await tx.payment.update({ where: { id: current.id }, data: { status: to } });
      await tx.paymentTransaction.create({
        data: {
          paymentId: current.id,
          idempotencyKey,
          fromStatus: current.status,
          toStatus: to,
          amountPaise: current.amountPaise,
          providerTransactionId: current.providerTransactionId,
          metadata: { provider: 'development', explicitSimulation: true },
        },
      });
      if (to === PaymentStatus.CAPTURED) {
        await tx.serviceRequest.update({
          where: { id: current.serviceRequestId },
          data: { amountPaidPaise: { increment: current.amountPaise } },
        });
        const booking = await tx.serviceRequest.findUniqueOrThrow({ where: { id: current.serviceRequestId } });
        if (booking.status === ServiceRequestStatus.PAYMENT_PENDING) {
          await this.bookings.transitionWithClient(
            tx,
            booking.id,
            ServiceRequestStatus.CONFIRMED,
            principal.actorType,
            principal.subject,
            'Payment captured by development provider',
          );
          await this.bookings.transitionWithClient(
            tx,
            booking.id,
            ServiceRequestStatus.AWAITING_ASSIGNMENT,
            principal.actorType,
            principal.subject,
            'Booking ready for assignment',
          );
        }
      }
      return tx.payment.findUniqueOrThrow({
        where: { id: current.id },
        include: { transactions: { orderBy: { createdAt: 'asc' } }, serviceRequest: { select: { reference: true, status: true } } },
      });
    });
  }

  private assertCanView(principal: AuthPrincipal, customerId: string): void {
    if (principal.actorType === ActorType.CUSTOMER && principal.subject !== customerId) {
      throw new ForbiddenException();
    }
    if (
      principal.actorType === ActorType.SYSTEM_USER &&
      !principal.roles.some((role) =>
        ([
          SystemRole.SUPER_ADMIN,
          SystemRole.ADMIN,
          SystemRole.MANAGER,
          SystemRole.ACCOUNTS,
        ] as SystemRole[]).includes(role),
      )
    ) {
      throw new ForbiddenException();
    }
    if (
      principal.actorType === ActorType.SYSTEM_USER &&
      !principal.roles.includes(SystemRole.SUPER_ADMIN) &&
      principal.permissions !== undefined &&
      !principal.permissions.includes('payments.read')
    ) {
      throw new ForbiddenException({
        code: 'INSUFFICIENT_PERMISSIONS',
        message: 'Payment read permission is required.',
      });
    }
  }
}
