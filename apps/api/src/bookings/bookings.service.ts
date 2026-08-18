import { BadRequestException, ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import {
  ActorType,
  AdditionalWorkStatus,
  NotificationChannel,
  Prisma,
  ServiceRequestStatus,
  SystemRole,
} from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../prisma/prisma.service';
import { RuntimeSettingsService } from '../platform/runtime-settings.service';
import { NotificationEngineService } from '../platform/notification-engine.service';
import { BookingStateMachine } from './booking-state-machine';
import { BookingListQueryDto } from './bookings.dto';

export const bookingDetailInclude = {
  items: { include: { addons: true } },
  payments: { orderBy: { createdAt: 'desc' as const }, include: { transactions: true } },
  assignments: {
    orderBy: { createdAt: 'desc' as const },
    include: {
      employee: {
        select: {
          id: true,
          employeeCode: true,
          employmentType: true,
          systemUser: { select: { name: true, mobile: true } },
        },
      },
    },
  },
  statusHistory: { orderBy: { createdAt: 'asc' as const } },
  photos: { orderBy: { createdAt: 'asc' as const } },
  additionalWork: { include: { items: true, approvals: true } },
  invoice: true,
} satisfies Prisma.ServiceRequestInclude;

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stateMachine: BookingStateMachine,
    @Optional() private readonly runtimeSettings?: RuntimeSettingsService,
    @Optional() private readonly notifications?: NotificationEngineService,
  ) {}

  async list(principal: AuthPrincipal, query: BookingListQueryDto) {
    this.assertOperationalPermission(principal, 'bookings.read');
    const where: Prisma.ServiceRequestWhereInput = {
      ...(principal.actorType === ActorType.CUSTOMER
        ? { customerId: principal.subject }
        : this.isEmployeeOnly(principal)
          ? { assignments: { some: { employee: { systemUserId: principal.subject } } } }
          : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.serviceRequest.count({ where }),
      this.prisma.serviceRequest.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          reference: true,
          status: true,
          scheduledStart: true,
          scheduledEnd: true,
          grandTotalPaise: true,
          amountPaidPaise: true,
          currency: true,
          items: { select: { serviceName: true, variantName: true, quantity: true } },
        },
      }),
    ]);
    return {
      data: rows,
      meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) },
    };
  }

  async detail(principal: AuthPrincipal, idOrReference: string) {
    this.assertOperationalPermission(principal, 'bookings.read');
    const booking = await this.prisma.serviceRequest.findFirst({
      where: { OR: [{ id: idOrReference }, { reference: idOrReference }] },
      include: bookingDetailInclude,
    });
    if (!booking) throw new NotFoundException({ code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' });
    await this.assertCanView(principal, booking.id, booking.customerId);
    return booking;
  }

  async invoice(principal: AuthPrincipal, idOrReference: string) {
    this.assertOperationalPermission(principal, 'bookings.read');
    const booking = await this.prisma.serviceRequest.findFirst({
      where: { OR: [{ id: idOrReference }, { reference: idOrReference }] },
      select: { id: true, customerId: true, invoice: true },
    });
    if (!booking) throw new NotFoundException({ code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' });
    await this.assertCanView(principal, booking.id, booking.customerId);
    if (!booking.invoice) {
      throw new NotFoundException({
        code: 'INVOICE_NOT_AVAILABLE',
        message: 'The invoice is created after booking completion.',
      });
    }
    return booking.invoice;
  }

  async transition(
    principal: AuthPrincipal,
    bookingId: string,
    to: ServiceRequestStatus,
    reason?: string,
  ) {
    const booking = await this.prisma.serviceRequest.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException({ code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' });
    this.assertOperationalPermission(principal, 'bookings.manage');
    await this.assertTransitionAuthority(
      principal,
      booking.id,
      booking.customerId,
      booking.status,
      to,
      booking.scheduledStart,
    );
    const updated = await this.prisma.$transaction((tx) =>
      this.transitionWithClient(tx, booking.id, to, principal.actorType, principal.subject, reason),
    );
    const event = to === ServiceRequestStatus.COMPLETED
      ? 'SERVICE_COMPLETED'
      : to === ServiceRequestStatus.CANCELLED
        ? 'BOOKING_CANCELLED'
        : null;
    if (event) {
      await this.notifications?.queue({
        recipientId: booking.customerId,
        customerId: booking.customerId,
        actorType: ActorType.CUSTOMER,
        event,
        channel: NotificationChannel.IN_APP,
        variables: { booking_reference: booking.reference },
        payload: { bookingId: booking.id },
      });
    }
    return updated;
  }

  async transitionWithClient(
    tx: Prisma.TransactionClient,
    bookingId: string,
    to: ServiceRequestStatus,
    actorType: ActorType,
    actorId: string,
    reason?: string,
    metadata?: Prisma.InputJsonValue,
  ) {
    const booking = await tx.serviceRequest.findUniqueOrThrow({ where: { id: bookingId } });
    this.stateMachine.assertTransition(booking.status, to);
    const updated = await tx.serviceRequest.update({
      where: { id: booking.id },
      data: {
        status: to,
        ...(to === ServiceRequestStatus.COMPLETED ? { customerClosedAt: new Date() } : {}),
        ...(to === ServiceRequestStatus.CANCELLED && reason ? { cancellationReason: reason } : {}),
      },
    });
    await tx.serviceRequestStatusHistory.create({
      data: {
        serviceRequestId: booking.id,
        fromStatus: booking.status,
        toStatus: to,
        actorType,
        actorId,
        reason,
        metadata,
      },
    });
    if (to === ServiceRequestStatus.COMPLETED) {
      const snapshot = await tx.serviceRequest.findUniqueOrThrow({
        where: { id: booking.id },
        include: {
          customer: { select: { id: true, name: true, mobile: true, email: true } },
          items: { include: { addons: true }, orderBy: { createdAt: 'asc' } },
          additionalWork: {
            where: { status: AdditionalWorkStatus.APPROVED },
            include: { items: { orderBy: { createdAt: 'asc' } } },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
      const approvedAdditionalSubtotalPaise = snapshot.additionalWork.reduce(
        (total, proposal) => total + proposal.subtotalPaise,
        0,
      );
      const approvedAdditionalTaxPaise = snapshot.additionalWork.reduce(
        (total, proposal) => total + proposal.taxPaise,
        0,
      );
      const lineItems = [
        ...snapshot.items.map((item) => ({
          ...item,
          source: 'BOOKING_ITEM',
        })),
        ...snapshot.additionalWork.flatMap((proposal) =>
          proposal.items.map((item) => {
            const lineSubtotalPaise = item.quantity * item.unitPricePaise;
            return {
              ...item,
              source: 'ADDITIONAL_WORK',
              additionalWorkRequestId: proposal.id,
              additionalWorkDescription: proposal.description,
              lineSubtotalPaise,
              lineTaxPaise: item.lineTotalPaise - lineSubtotalPaise,
            };
          }),
        ),
      ];
      const outstandingPaise = Math.max(0, snapshot.grandTotalPaise - snapshot.amountPaidPaise);
      const invoiceNumber = this.runtimeSettings
        ? await this.runtimeSettings.invoiceNumber(snapshot.reference)
        : snapshot.reference.replace('WHYX-SR-', 'WHYX-INV-');
      await tx.invoice.upsert({
        where: { serviceRequestId: snapshot.id },
        update: {
          amountPaidPaise: snapshot.amountPaidPaise,
          outstandingPaise,
          status:
            outstandingPaise === 0
              ? 'PAID'
              : snapshot.amountPaidPaise > 0
                ? 'PARTIALLY_PAID'
                : 'UNPAID',
        },
        create: {
          invoiceNumber,
          serviceRequestId: snapshot.id,
          billingSnapshot: {
            customer: snapshot.customer,
            address: snapshot.addressSnapshot,
          } as Prisma.InputJsonObject,
          lineItems: JSON.parse(JSON.stringify(lineItems)) as Prisma.InputJsonValue,
          subtotalPaise: snapshot.subtotalPaise + approvedAdditionalSubtotalPaise,
          discountPaise: snapshot.discountPaise,
          taxPaise: snapshot.taxPaise + approvedAdditionalTaxPaise,
          totalPaise: snapshot.grandTotalPaise,
          amountPaidPaise: snapshot.amountPaidPaise,
          outstandingPaise,
          status:
            outstandingPaise === 0
              ? 'PAID'
              : snapshot.amountPaidPaise > 0
                ? 'PARTIALLY_PAID'
                : 'UNPAID',
          issueDate: new Date(),
        },
      });
    }
    return updated;
  }

  private async assertCanView(principal: AuthPrincipal, bookingId: string, customerId: string): Promise<void> {
    if (principal.actorType === ActorType.CUSTOMER) {
      if (customerId !== principal.subject) throw new ForbiddenException();
      return;
    }
    if (!this.isEmployeeOnly(principal)) return;
    const assigned = await this.prisma.serviceRequestAssignment.count({
      where: { serviceRequestId: bookingId, employee: { systemUserId: principal.subject } },
    });
    if (!assigned) throw new ForbiddenException();
  }

  private async assertTransitionAuthority(
    principal: AuthPrincipal,
    bookingId: string,
    customerId: string,
    from: ServiceRequestStatus,
    to: ServiceRequestStatus,
    scheduledStart: Date | null,
  ): Promise<void> {
    if (principal.actorType === ActorType.CUSTOMER) {
      const customerAllowed =
        customerId === principal.subject &&
        ((from === ServiceRequestStatus.CUSTOMER_CONFIRMATION_PENDING && to === ServiceRequestStatus.COMPLETED) ||
          (to === ServiceRequestStatus.CANCELLED &&
            ([
              ServiceRequestStatus.CREATED,
              ServiceRequestStatus.PAYMENT_PENDING,
              ServiceRequestStatus.CONFIRMED,
              ServiceRequestStatus.AWAITING_ASSIGNMENT,
            ] as ServiceRequestStatus[]).includes(from)));
      if (!customerAllowed) throw new ForbiddenException({ code: 'BOOKING_TRANSITION_FORBIDDEN', message: 'Customer cannot make this status change.' });
      if (to === ServiceRequestStatus.CANCELLED && this.runtimeSettings) {
        await this.runtimeSettings.assertCustomerCancellationAllowed(scheduledStart);
      }
      return;
    }
    if (this.isEmployeeOnly(principal)) {
      const assigned = await this.prisma.serviceRequestAssignment.count({
        where: { serviceRequestId: bookingId, employee: { systemUserId: principal.subject }, status: 'ACTIVE' },
      });
      const employeeAllowed = ([
        ServiceRequestStatus.EMPLOYEE_ACKNOWLEDGED,
        ServiceRequestStatus.VISIT_SCHEDULED,
        ServiceRequestStatus.EN_ROUTE,
        ServiceRequestStatus.ARRIVED,
        ServiceRequestStatus.SERVICE_STARTED,
        ServiceRequestStatus.WORK_IN_PROGRESS,
        ServiceRequestStatus.SERVICE_COMPLETED_BY_EMPLOYEE,
        ServiceRequestStatus.CUSTOMER_CONFIRMATION_PENDING,
      ] as ServiceRequestStatus[]).includes(to);
      if (!assigned || !employeeAllowed) throw new ForbiddenException({ code: 'BOOKING_TRANSITION_FORBIDDEN', message: 'Employee cannot make this status change.' });
      if (to === ServiceRequestStatus.SERVICE_STARTED) {
        const beforePhotos = await this.prisma.servicePhoto.count({
          where: { serviceRequestId: bookingId, photoType: 'BEFORE' },
        });
        if (!beforePhotos) {
          throw new BadRequestException({
            code: 'BEFORE_PHOTO_REQUIRED',
            message: 'Upload at least one before-work photograph.',
          });
        }
      }
      if (to === ServiceRequestStatus.SERVICE_COMPLETED_BY_EMPLOYEE) {
        const afterPhotos = await this.prisma.servicePhoto.count({
          where: { serviceRequestId: bookingId, photoType: 'AFTER' },
        });
        if (!afterPhotos) {
          throw new BadRequestException({
            code: 'AFTER_PHOTO_REQUIRED',
            message: 'Upload at least one after-work photograph.',
          });
        }
      }
    }
  }

  private isEmployeeOnly(principal: AuthPrincipal): boolean {
    const operationalRoles: SystemRole[] = [
      SystemRole.SUPER_ADMIN,
      SystemRole.ADMIN,
      SystemRole.MANAGER,
      SystemRole.ACCOUNTS,
    ];
    return !principal.roles.some((role) => operationalRoles.includes(role));
  }

  private assertOperationalPermission(principal: AuthPrincipal, permission: string): void {
    if (principal.actorType !== ActorType.SYSTEM_USER || this.isEmployeeOnly(principal)) return;
    if (principal.roles.includes(SystemRole.SUPER_ADMIN) || principal.permissions === undefined) return;
    if (!principal.permissions.includes(permission)) {
      throw new ForbiddenException({
        code: 'INSUFFICIENT_PERMISSIONS',
        message: 'Your account is not permitted to perform this booking action.',
        details: { requiredPermissions: [permission] },
      });
    }
  }
}
