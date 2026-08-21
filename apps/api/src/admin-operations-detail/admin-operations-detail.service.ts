import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ActorType,
  MediaClaimType,
  ServiceRequestStatus,
  SystemRole,
} from '../../generated/prisma';
import { SERVICE_REQUEST_TRANSITIONS } from '../bookings/booking-state-machine';
import { BookingsService } from '../bookings/bookings.service';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../prisma/prisma.service';

type ActorReference = { actorType: ActorType; actorId: string };
type ActorView = { id: string; actorType: ActorType; name: string };

const bookingReadRoles = [
  SystemRole.SUPER_ADMIN,
  SystemRole.ADMIN,
  SystemRole.MANAGER,
  SystemRole.ACCOUNTS,
] as const;
const bookingManageRoles = [
  SystemRole.SUPER_ADMIN,
  SystemRole.ADMIN,
  SystemRole.MANAGER,
] as const;
const paymentReadRoles = [
  SystemRole.SUPER_ADMIN,
  SystemRole.ADMIN,
  SystemRole.ACCOUNTS,
] as const;

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.length > 0)
    : [];
}

function statusLabel(value: string): string {
  return value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

@Injectable()
export class AdminOperationsDetailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
  ) {}

  async booking(principal: AuthPrincipal, idOrReference: string) {
    this.assertRoles(principal, bookingReadRoles);
    const booking = await this.prisma.serviceRequest.findFirst({
      where: { OR: [{ id: idOrReference }, { reference: idOrReference }] },
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            mobile: true,
            email: true,
            mobileVerified: true,
            status: true,
          },
        },
        pincode: { select: { id: true, code: true, locality: true } },
        quoteRequest: { select: { id: true, reference: true, status: true } },
        quotation: {
          select: {
            id: true,
            status: true,
            currentRevision: {
              select: { id: true, revisionNumber: true, totalPaise: true, currency: true },
            },
          },
        },
        items: { orderBy: { createdAt: 'asc' }, include: { addons: { orderBy: { createdAt: 'asc' } } } },
        assignments: {
          orderBy: { createdAt: 'desc' },
          include: {
            employee: {
              select: {
                id: true,
                employeeCode: true,
                employmentType: true,
                systemUser: { select: { id: true, name: true, mobile: true } },
              },
            },
          },
        },
        statusHistory: { orderBy: { createdAt: 'asc' } },
        photos: { orderBy: { createdAt: 'asc' } },
        notes: { orderBy: { createdAt: 'desc' } },
        additionalWork: {
          orderBy: { createdAt: 'desc' },
          include: {
            items: { orderBy: { createdAt: 'asc' } },
            approvals: { orderBy: { createdAt: 'asc' } },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          include: {
            transactions: { orderBy: { createdAt: 'asc' } },
            refunds: { orderBy: { createdAt: 'desc' } },
          },
        },
        invoice: true,
        review: true,
      },
    });
    if (!booking) {
      throw new NotFoundException({ code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' });
    }

    const actorReferences: ActorReference[] = [
      ...booking.statusHistory.map(({ actorType, actorId }) => ({ actorType, actorId })),
      ...booking.notes.map(({ actorType, actorId }) => ({ actorType, actorId })),
      ...booking.assignments.flatMap(({ assignedByUserId }) => [{ actorType: ActorType.SYSTEM_USER, actorId: assignedByUserId }]),
      ...booking.additionalWork.flatMap((work) => [
        { actorType: ActorType.SYSTEM_USER, actorId: work.proposedByUserId },
        ...work.approvals.map(({ actorType, actorId }) => ({ actorType, actorId })),
      ]),
    ];
    const actors = await this.actorMap(actorReferences);
    const storageKeys = [
      ...booking.photos.map(({ storageKey }) => storageKey),
      ...booking.additionalWork.flatMap(({ photos }) => stringList(photos)),
    ];
    const assets = storageKeys.length
      ? await this.prisma.mediaAsset.findMany({
          where: { storageKey: { in: [...new Set(storageKeys)] } },
          select: {
            id: true,
            storageKey: true,
            mediaType: true,
            mimeType: true,
            extension: true,
            sizeBytes: true,
            claimedByType: true,
            claimedById: true,
            claimedAt: true,
            createdAt: true,
          },
        })
      : [];
    const assetsByStorageKey = new Map(assets.map((asset) => [asset.storageKey, asset]));
    const canReadServiceProofs = this.hasAnyRole(principal, bookingManageRoles);

    const {
      statusHistory,
      notes,
      assignments,
      photos,
      additionalWork,
      payments,
      idempotencyKey: _idempotencyKey,
      ...bookingRecord
    } = booking;
    return {
      ...bookingRecord,
      capabilities: {
        canAddInternalNote: this.hasAnyRole(principal, bookingManageRoles),
        canReadServiceProofs,
        canCancel:
          this.hasAnyRole(principal, bookingManageRoles) &&
          SERVICE_REQUEST_TRANSITIONS[booking.status].includes(ServiceRequestStatus.CANCELLED),
      },
      statusHistory: statusHistory.map((event) => ({
        ...event,
        actor: this.actor(actors, event),
      })),
      notes: notes.map((note) => ({
        ...note,
        actor: this.actor(actors, note),
      })),
      assignments: assignments.map((assignment) => ({
        ...assignment,
        assignedBy: this.actor(actors, {
          actorType: ActorType.SYSTEM_USER,
          actorId: assignment.assignedByUserId,
        }),
      })),
      photos: photos.map(({ storageKey, ...photo }) => {
        const asset = assetsByStorageKey.get(storageKey);
        const usable =
          asset?.claimedByType === MediaClaimType.SERVICE_PHOTO &&
          asset.claimedById === photo.id &&
          Boolean(asset.claimedAt);
        return { ...photo, media: canReadServiceProofs && usable && asset ? this.media(asset) : null };
      }),
      additionalWork: additionalWork.map(({ photos: rawPhotos, ...work }) => {
        const keys = stringList(rawPhotos);
        const media = keys.flatMap((key) => {
          const asset = assetsByStorageKey.get(key);
          return canReadServiceProofs && asset?.claimedAt ? [this.media(asset)] : [];
        });
        return {
          ...work,
          proposedBy: this.actor(actors, {
            actorType: ActorType.SYSTEM_USER,
            actorId: work.proposedByUserId,
          }),
          approvals: work.approvals.map((approval) => ({
            ...approval,
            actor: this.actor(actors, approval),
          })),
          media,
          unavailableMediaCount: Math.max(0, keys.length - media.length),
        };
      }),
      payments: payments.map((payment) => this.safePayment(payment)),
    };
  }

  async addInternalNote(principal: AuthPrincipal, bookingId: string, noteText: string) {
    this.assertRoles(principal, bookingManageRoles);
    const note = await this.prisma.$transaction(async (tx) => {
      const booking = await tx.serviceRequest.findUnique({
        where: { id: bookingId },
        select: { id: true },
      });
      if (!booking) {
        throw new NotFoundException({ code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' });
      }
      const created = await tx.serviceNote.create({
        data: {
          serviceRequestId: booking.id,
          actorType: ActorType.SYSTEM_USER,
          actorId: principal.subject,
          note: noteText,
          visibleToCustomer: false,
        },
      });
      await tx.auditLog.create({
        data: {
          userId: principal.subject,
          action: 'ADMIN_SERVICE_NOTE_CREATED',
          entityType: 'ServiceRequest',
          entityId: booking.id,
          newValue: { noteId: created.id, visibleToCustomer: false },
        },
      });
      return created;
    });
    const actors = await this.actorMap([{ actorType: ActorType.SYSTEM_USER, actorId: principal.subject }]);
    return { ...note, actor: this.actor(actors, note) };
  }

  async cancelBooking(principal: AuthPrincipal, bookingId: string, reason: string) {
    this.assertRoles(principal, bookingManageRoles);
    const previous = await this.prisma.serviceRequest.findUnique({ where: { id: bookingId } });
    if (!previous) {
      throw new NotFoundException({ code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' });
    }
    const updated = await this.bookings.transition(
      principal,
      bookingId,
      ServiceRequestStatus.CANCELLED,
      reason,
    );
    await this.prisma.auditLog.create({
      data: {
        userId: principal.subject,
        action: 'ADMIN_BOOKING_CANCELLED',
        entityType: 'ServiceRequest',
        entityId: previous.id,
        previousValue: { status: previous.status, cancellationReason: previous.cancellationReason },
        newValue: { status: updated.status, cancellationReason: updated.cancellationReason },
      },
    });
    return this.booking(principal, bookingId);
  }

  async approveReview(principal: AuthPrincipal, idOrReference: string) {
    this.assertRoles(principal, bookingManageRoles);
    const booking = await this.prisma.serviceRequest.findFirst({
      where: { OR: [{ id: idOrReference }, { reference: idOrReference }] },
      select: {
        id: true,
        review: { select: { id: true, approved: true } },
      },
    });
    if (!booking) {
      throw new NotFoundException({ code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' });
    }
    if (!booking.review) {
      throw new NotFoundException({
        code: 'REVIEW_NOT_FOUND',
        message: 'This booking does not have a customer review yet.',
      });
    }
    if (!booking.review.approved) {
      await this.prisma.$transaction([
        this.prisma.review.update({
          where: { id: booking.review.id },
          data: {
            approved: true,
            approvedAt: new Date(),
            approvedByUserId: principal.subject,
            rejectedAt: null,
            rejectedByUserId: null,
          },
        }),
        this.prisma.auditLog.create({
          data: {
            userId: principal.subject,
            action: 'ADMIN_REVIEW_APPROVED',
            entityType: 'Review',
            entityId: booking.review.id,
            previousValue: { approved: false },
            newValue: { approved: true, bookingId: booking.id },
          },
        }),
      ]);
    }
    return this.booking(principal, booking.id);
  }

  async customer(principal: AuthPrincipal, customerId: string) {
    this.assertRoles(principal, bookingReadRoles);
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      include: {
        addresses: { orderBy: [{ deletedAt: 'asc' }, { isDefault: 'desc' }, { createdAt: 'desc' }] },
        serviceRequests: {
          orderBy: { createdAt: 'desc' },
          include: {
            items: { orderBy: { createdAt: 'asc' }, select: { id: true, serviceName: true, variantName: true, quantity: true } },
            statusHistory: { orderBy: { createdAt: 'desc' } },
          },
        },
        quoteRequests: {
          orderBy: { createdAt: 'desc' },
          include: {
            service: { select: { id: true, name: true, code: true } },
            statusHistory: { orderBy: { createdAt: 'desc' } },
            serviceRequests: { select: { id: true, reference: true, status: true } },
            quotations: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                status: true,
                currentRevision: {
                  select: { id: true, revisionNumber: true, totalPaise: true, currency: true },
                },
              },
            },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          include: {
            serviceRequest: { select: { id: true, reference: true, status: true } },
            transactions: { orderBy: { createdAt: 'desc' } },
            refunds: { orderBy: { createdAt: 'desc' } },
          },
        },
        notifications: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!customer) {
      throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND', message: 'Customer not found.' });
    }
    const actorReferences: ActorReference[] = [
      ...customer.serviceRequests.flatMap((booking) =>
        booking.statusHistory.map(({ actorType, actorId }) => ({ actorType, actorId })),
      ),
      ...customer.quoteRequests.flatMap((quote) =>
        quote.statusHistory.map(({ actorType, actorId }) => ({ actorType, actorId })),
      ),
    ];
    const actors = await this.actorMap(actorReferences);
    const activity = [
      ...customer.serviceRequests.flatMap((booking) =>
        booking.statusHistory.map((event) => ({
          id: `booking:${event.id}`,
          kind: 'BOOKING_STATUS',
          title: `Booking ${statusLabel(event.toStatus)}`,
          detail: booking.reference,
          occurredAt: event.createdAt,
          actor: this.actor(actors, event),
          entityId: booking.id,
        })),
      ),
      ...customer.quoteRequests.flatMap((quote) =>
        quote.statusHistory.map((event) => ({
          id: `quote:${event.id}`,
          kind: 'QUOTE_STATUS',
          title: `Quote ${statusLabel(event.toStatus)}`,
          detail: quote.reference,
          occurredAt: event.createdAt,
          actor: this.actor(actors, event),
          entityId: quote.id,
        })),
      ),
      ...customer.payments.flatMap((payment) =>
        payment.transactions.map((transaction) => ({
          id: `payment:${transaction.id}`,
          kind: 'PAYMENT_STATUS',
          title: `Payment ${statusLabel(transaction.toStatus)}`,
          detail: payment.reference,
          occurredAt: transaction.createdAt,
          actor: null,
          entityId: payment.id,
        })),
      ),
      ...customer.notifications.map((notification) => ({
        id: `notification:${notification.id}`,
        kind: 'NOTIFICATION',
        title: notification.title,
        detail: `${statusLabel(notification.channel)} · ${statusLabel(notification.status)}`,
        occurredAt: notification.createdAt,
        actor: null,
        entityId: notification.id,
      })),
    ].sort((left, right) => right.occurredAt.getTime() - left.occurredAt.getTime());

    const {
      payments,
      serviceRequests,
      quoteRequests,
      notifications,
      ...customerRecord
    } = customer;
    return {
      ...customerRecord,
      serviceRequests: serviceRequests.map(({ idempotencyKey: _idempotencyKey, statusHistory: _statusHistory, ...booking }) => booking),
      quoteRequests: quoteRequests.map(({ statusHistory: _statusHistory, ...quote }) => quote),
      payments: payments.map((payment) => this.safePayment(payment)),
      notifications: notifications.map(({ payload: _payload, recipientId: _recipientId, customerId: _customerId, ...notification }) => notification),
      activity,
      summary: {
        bookingCount: customer.serviceRequests.length,
        quoteCount: customer.quoteRequests.length,
        paymentCount: customer.payments.length,
        notificationCount: customer.notifications.length,
        capturedPaise: customer.payments
          .filter((payment) => payment.status === 'CAPTURED')
          .reduce((sum, payment) => sum + payment.amountPaise, 0),
      },
    };
  }

  async payment(principal: AuthPrincipal, idOrReference: string) {
    this.assertRoles(principal, paymentReadRoles);
    const payment = await this.prisma.payment.findFirst({
      where: { OR: [{ id: idOrReference }, { reference: idOrReference }] },
      include: {
        customer: { select: { id: true, name: true, mobile: true, email: true, status: true } },
        serviceRequest: {
          include: {
            items: { orderBy: { createdAt: 'asc' }, select: { id: true, serviceName: true, variantName: true, quantity: true, lineTotalPaise: true } },
            invoice: true,
          },
        },
        transactions: { orderBy: { createdAt: 'asc' } },
        refunds: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!payment) {
      throw new NotFoundException({ code: 'PAYMENT_NOT_FOUND', message: 'Payment not found.' });
    }
    const metadata = record(payment.providerMetadata);
    const reconciliation = record(metadata.reconciliation);
    const reconciledById = typeof reconciliation.reconciledByUserId === 'string'
      ? reconciliation.reconciledByUserId
      : null;
    const reconciledBy = reconciledById
      ? await this.prisma.systemUser.findUnique({
          where: { id: reconciledById },
          select: { id: true, name: true },
        })
      : null;
    const safe = this.safePayment(payment);
    return {
      ...safe,
      customer: payment.customer,
      serviceRequest: this.safeBookingLink(payment.serviceRequest),
      outstandingPaise: payment.serviceRequest.invoice?.outstandingPaise
        ?? Math.max(0, payment.serviceRequest.grandTotalPaise - payment.serviceRequest.amountPaidPaise),
      reconciliation: {
        settlementReference:
          typeof reconciliation.settlementReference === 'string'
            ? reconciliation.settlementReference
            : null,
        note: typeof reconciliation.note === 'string' ? reconciliation.note : null,
        reconciledAt:
          typeof reconciliation.reconciledAt === 'string' ? reconciliation.reconciledAt : null,
        reconciledBy,
      },
      refundCapability: {
        enabled: false,
        reason: 'Refund creation is unavailable because no production payment-provider refund command is configured.',
      },
    };
  }

  private safePayment<Payment extends {
    providerMetadata?: unknown;
    transactions?: Array<{ metadata?: unknown; idempotencyKey?: string } & Record<string, unknown>>;
  }>(payment: Payment) {
    const { providerMetadata: _providerMetadata, transactions, ...safe } = payment;
    return {
      ...safe,
      ...(transactions
        ? {
            transactions: transactions.map(({ metadata: _metadata, idempotencyKey: _idempotencyKey, ...transaction }) => transaction),
          }
        : {}),
    };
  }

  private safeBookingLink<Booking extends {
    idempotencyKey?: string | null;
    customerId?: string;
    pincodeId?: string;
    quoteRequestId?: string | null;
    quotationId?: string | null;
  }>(booking: Booking) {
    const {
      idempotencyKey: _idempotencyKey,
      customerId: _customerId,
      pincodeId: _pincodeId,
      quoteRequestId: _quoteRequestId,
      quotationId: _quotationId,
      ...safe
    } = booking;
    return safe;
  }

  private media(asset: {
    id: string;
    mediaType: string;
    mimeType: string;
    extension: string;
    sizeBytes: number;
    createdAt: Date;
  }) {
    return {
      id: asset.id,
      mediaType: asset.mediaType,
      mimeType: asset.mimeType,
      extension: asset.extension,
      sizeBytes: asset.sizeBytes,
      createdAt: asset.createdAt,
      contentUrl: `/media/assets/${asset.id}/content`,
    };
  }

  private async actorMap(references: ActorReference[]): Promise<Map<string, ActorView>> {
    const systemIds = [...new Set(references
      .filter(({ actorType }) => actorType === ActorType.SYSTEM_USER)
      .map(({ actorId }) => actorId))];
    const customerIds = [...new Set(references
      .filter(({ actorType }) => actorType === ActorType.CUSTOMER)
      .map(({ actorId }) => actorId))];
    const [users, customers] = await Promise.all([
      systemIds.length
        ? this.prisma.systemUser.findMany({
            where: { id: { in: systemIds } },
            select: { id: true, name: true },
          })
        : [],
      customerIds.length
        ? this.prisma.customer.findMany({
            where: { id: { in: customerIds } },
            select: { id: true, name: true },
          })
        : [],
    ]);
    const actors = new Map<string, ActorView>();
    users.forEach((user) => actors.set(`${ActorType.SYSTEM_USER}:${user.id}`, {
      id: user.id,
      actorType: ActorType.SYSTEM_USER,
      name: user.name,
    }));
    customers.forEach((customer) => actors.set(`${ActorType.CUSTOMER}:${customer.id}`, {
      id: customer.id,
      actorType: ActorType.CUSTOMER,
      name: customer.name,
    }));
    return actors;
  }

  private actor(actors: Map<string, ActorView>, reference: ActorReference): ActorView {
    return actors.get(`${reference.actorType}:${reference.actorId}`) ?? {
      id: reference.actorId,
      actorType: reference.actorType,
      name: reference.actorType === ActorType.CUSTOMER ? 'Customer' : 'Former system user',
    };
  }

  private assertRoles(principal: AuthPrincipal, roles: readonly SystemRole[]): void {
    if (principal.actorType !== ActorType.SYSTEM_USER || !this.hasAnyRole(principal, roles)) {
      throw new ForbiddenException({
        code: 'ADMIN_OPERATION_FORBIDDEN',
        message: 'Your role cannot access this operations record.',
      });
    }
  }

  private hasAnyRole(principal: AuthPrincipal, roles: readonly SystemRole[]): boolean {
    return principal.roles.some((role) => roles.includes(role));
  }
}
