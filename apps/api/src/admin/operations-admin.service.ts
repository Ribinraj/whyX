import { Injectable } from '@nestjs/common';
import { AssignmentStatus, PaymentStatus, Prisma, ServiceRequestStatus } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { AdminListQueryDto } from './admin.dto';

@Injectable()
export class OperationsAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard() {
    const now = new Date();
    const { start, end } = this.istDayRange(now);
    const travelStatuses: ServiceRequestStatus[] = [
      ServiceRequestStatus.EMPLOYEE_ACKNOWLEDGED,
      ServiceRequestStatus.VISIT_SCHEDULED,
      ServiceRequestStatus.EN_ROUTE,
      ServiceRequestStatus.ARRIVED,
    ];
    const workStatuses: ServiceRequestStatus[] = [
      ServiceRequestStatus.SERVICE_STARTED,
      ServiceRequestStatus.WORK_IN_PROGRESS,
      ServiceRequestStatus.ADDITIONAL_WORK_APPROVAL_PENDING,
      ServiceRequestStatus.SERVICE_COMPLETED_BY_EMPLOYEE,
      ServiceRequestStatus.CUSTOMER_CONFIRMATION_PENDING,
    ];
    const [
      todaysBookingRows,
      pendingAssignment,
      urgentUnassigned,
      assigned,
      traveling,
      inProgress,
      completedToday,
      paymentPending,
      quoteRequestsPending,
      cancellations,
      activeEmployees,
      thirdPartyWorkers,
      capturedRevenue,
      bookingAmounts,
      recentActivity,
      servicesByCategory,
      unassignedRows,
    ] = await Promise.all([
      this.prisma.serviceRequest.findMany({
        where: { scheduledStart: { gte: start, lt: end } },
        select: { scheduledStart: true },
      }),
      this.prisma.serviceRequest.count({ where: { status: ServiceRequestStatus.AWAITING_ASSIGNMENT } }),
      this.prisma.serviceRequest.count({
        where: {
          status: ServiceRequestStatus.AWAITING_ASSIGNMENT,
          scheduledStart: { lte: new Date(now.getTime() + 2 * 60 * 60 * 1000) },
        },
      }),
      this.prisma.serviceRequest.count({ where: { status: ServiceRequestStatus.ASSIGNED } }),
      this.prisma.serviceRequest.count({ where: { status: { in: travelStatuses } } }),
      this.prisma.serviceRequest.count({ where: { status: { in: workStatuses } } }),
      this.prisma.serviceRequestStatusHistory.count({
        where: { toStatus: ServiceRequestStatus.COMPLETED, createdAt: { gte: start, lt: end } },
      }),
      this.prisma.payment.count({ where: { status: { in: [PaymentStatus.PENDING, PaymentStatus.INITIATED, PaymentStatus.AUTHORIZED] } } }),
      this.prisma.quoteRequest.count({ where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUIRED'] } } }),
      this.prisma.serviceRequest.count({ where: { status: ServiceRequestStatus.CANCELLED, updatedAt: { gte: start, lt: end } } }),
      this.prisma.employee.count({ where: { active: true } }),
      this.prisma.employee.count({ where: { active: true, employmentType: 'THIRD_PARTY' } }),
      this.prisma.payment.aggregate({ where: { status: PaymentStatus.CAPTURED }, _sum: { amountPaise: true } }),
      this.prisma.serviceRequest.aggregate({
        where: {
          status: {
            notIn: [
              ServiceRequestStatus.CANCELLED,
              ServiceRequestStatus.REFUND_PENDING,
              ServiceRequestStatus.REFUNDED,
            ],
          },
        },
        _sum: { grandTotalPaise: true, amountPaidPaise: true },
      }),
      this.prisma.serviceRequestStatusHistory.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          serviceRequest: {
            select: {
              reference: true,
              pincode: { select: { locality: true, code: true } },
              items: { take: 1, orderBy: { createdAt: 'asc' }, select: { serviceName: true } },
            },
          },
        },
      }),
      this.prisma.category.findMany({
        where: { active: true, deletedAt: null },
        select: { id: true, name: true, _count: { select: { services: { where: { active: true, deletedAt: null } } } } },
      }),
      this.prisma.serviceRequest.findMany({
        where: { status: ServiceRequestStatus.AWAITING_ASSIGNMENT },
        take: 6,
        orderBy: [{ scheduledStart: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          reference: true,
          scheduledStart: true,
          scheduledEnd: true,
          createdAt: true,
          pincode: { select: { locality: true, code: true } },
          items: { orderBy: { createdAt: 'asc' }, select: { serviceName: true } },
        },
      }),
    ]);
    const total = bookingAmounts._sum.grandTotalPaise ?? 0;
    const paid = bookingAmounts._sum.amountPaidPaise ?? 0;
    const todaysBookings = todaysBookingRows.length;
    return {
      timezone: 'Asia/Kolkata',
      todaysBookings,
      pendingAssignment,
      urgentUnassigned,
      assigned,
      traveling,
      inProgress,
      completedToday,
      paymentPending,
      quoteRequestsPending,
      cancellations,
      revenuePaise: capturedRevenue._sum.amountPaise ?? 0,
      outstandingPaise: Math.max(0, total - paid),
      activeEmployees,
      thirdPartyWorkers,
      servicesByCategory: servicesByCategory.map((category) => ({
        categoryId: category.id,
        categoryName: category.name,
        serviceCount: category._count.services,
      })),
      bookingTrend: this.bookingTrend(todaysBookingRows.map(({ scheduledStart }) => scheduledStart)),
      pipeline: [
        { key: 'awaiting', label: 'Awaiting assignment', count: pendingAssignment, color: '#F87909' },
        { key: 'assigned', label: 'Assigned', count: assigned, color: '#0153D6' },
        { key: 'traveling', label: 'En route / arrived', count: traveling, color: '#7C3AED' },
        { key: 'progress', label: 'Work in progress', count: inProgress, color: '#0E7490' },
        { key: 'completed', label: 'Completed today', count: completedToday, color: '#059669' },
      ],
      activity: recentActivity.map((event) => ({
        id: event.id,
        time: this.istTime(event.createdAt),
        title: this.statusTitle(event.toStatus),
        detail: [
          event.serviceRequest.reference,
          event.serviceRequest.items[0]?.serviceName,
          event.serviceRequest.pincode.locality?.trim() || event.serviceRequest.pincode.code,
        ].filter(Boolean).join(' · '),
        tone: this.activityTone(event.toStatus),
      })),
      unassigned: unassignedRows.map((booking) => ({
        id: booking.id,
        reference: booking.reference,
        service: booking.items.length > 1
          ? `${booking.items[0]?.serviceName ?? 'Service visit'} +${booking.items.length - 1}`
          : booking.items[0]?.serviceName ?? 'Service visit',
        locality: booking.pincode.locality?.trim() || booking.pincode.code,
        slot: this.istSlot(booking.scheduledStart, booking.scheduledEnd),
        age: this.age(booking.createdAt, now),
        priority: booking.scheduledStart.getTime() <= now.getTime() + 2 * 60 * 60 * 1000 ? 'High' : 'Standard',
      })),
    };
  }

  private istDayRange(now: Date): { start: Date; end: Date } {
    const offsetMs = 330 * 60 * 1000;
    const shifted = new Date(now.getTime() + offsetMs);
    const startMs = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - offsetMs;
    return { start: new Date(startMs), end: new Date(startMs + 24 * 60 * 60 * 1000) };
  }

  private bookingTrend(starts: Date[]): Array<{ hour: string; bookings: number }> {
    const buckets = Array.from({ length: 8 }, (_, index) => ({
      hour: `${String(index * 3).padStart(2, '0')}:00`,
      bookings: 0,
    }));
    starts.forEach((start) => {
      const ist = new Date(start.getTime() + 330 * 60 * 1000);
      buckets[Math.floor(ist.getUTCHours() / 3)]!.bookings += 1;
    });
    return buckets;
  }

  private istTime(value: Date): string {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(value);
  }

  private istSlot(start: Date, end: Date): string {
    const date = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
    }).format(start);
    return `${date} · ${this.istTime(start)}–${this.istTime(end)}`;
  }

  private age(createdAt: Date, now: Date): string {
    const minutes = Math.max(0, Math.floor((now.getTime() - createdAt.getTime()) / 60_000));
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
  }

  private statusTitle(status: ServiceRequestStatus): string {
    const label = status.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, (character) => character.toUpperCase());
    return `Booking ${label}`;
  }

  private activityTone(status: ServiceRequestStatus): 'blue' | 'orange' | 'green' | 'slate' {
    const greenStatuses: ServiceRequestStatus[] = [
      ServiceRequestStatus.SERVICE_COMPLETED_BY_EMPLOYEE,
      ServiceRequestStatus.CUSTOMER_CONFIRMATION_PENDING,
      ServiceRequestStatus.COMPLETED,
    ];
    const orangeStatuses: ServiceRequestStatus[] = [
      ServiceRequestStatus.ADDITIONAL_WORK_APPROVAL_PENDING,
      ServiceRequestStatus.CANCELLED,
      ServiceRequestStatus.REFUND_PENDING,
      ServiceRequestStatus.REFUNDED,
      ServiceRequestStatus.ON_HOLD,
    ];
    const blueStatuses: ServiceRequestStatus[] = [
      ServiceRequestStatus.ASSIGNED,
      ServiceRequestStatus.EMPLOYEE_ACKNOWLEDGED,
      ServiceRequestStatus.VISIT_SCHEDULED,
      ServiceRequestStatus.EN_ROUTE,
      ServiceRequestStatus.ARRIVED,
      ServiceRequestStatus.SERVICE_STARTED,
      ServiceRequestStatus.WORK_IN_PROGRESS,
    ];
    if (greenStatuses.includes(status)) return 'green';
    if (orangeStatuses.includes(status)) return 'orange';
    if (blueStatuses.includes(status)) return 'blue';
    return 'slate';
  }

  async bookings(query: AdminListQueryDto, status?: ServiceRequestStatus) {
    const where: Prisma.ServiceRequestWhereInput = {
      ...(status ? { status } : {}),
      ...(query.paymentStatus ? { payments: { some: { status: query.paymentStatus } } } : {}),
      ...(query.assigned === undefined
        ? {}
        : query.assigned
          ? { assignments: { some: { status: AssignmentStatus.ACTIVE } } }
          : { assignments: { none: { status: AssignmentStatus.ACTIVE } } }),
      ...(query.search
        ? {
            OR: [
              { reference: { contains: query.search } },
              { customer: { name: { contains: query.search } } },
              { customer: { mobile: { contains: query.search } } },
              { items: { some: { serviceName: { contains: query.search } } } },
            ],
          }
        : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.serviceRequest.count({ where }),
      this.prisma.serviceRequest.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: this.bookingOrder(query),
        include: {
          customer: { select: { id: true, name: true, mobile: true } },
          pincode: { select: { id: true, code: true, locality: true } },
          items: true,
          assignments: {
            where: { status: AssignmentStatus.ACTIVE },
            include: { employee: { include: { systemUser: { select: { name: true, mobile: true } } } } },
          },
          payments: true,
        },
      }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) } };
  }

  async quotes(query: AdminListQueryDto) {
    const where: Prisma.QuoteRequestWhereInput = {
      ...(query.quoteStatus ? { status: query.quoteStatus } : {}),
      ...(query.search
        ? {
            OR: [
              { reference: { contains: query.search } },
              { customer: { name: { contains: query.search } } },
              { customer: { mobile: { contains: query.search } } },
              { service: { name: { contains: query.search } } },
            ],
          }
        : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.quoteRequest.count({ where }),
      this.prisma.quoteRequest.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: this.quoteOrder(query),
        include: {
          customer: { select: { id: true, name: true, mobile: true } },
          service: { select: { id: true, name: true, code: true } },
          quotations: {
            include: { currentRevision: true },
            orderBy: { createdAt: 'desc' },
          },
          _count: { select: { answers: true, messages: true } },
        },
      }),
    ]);
    const attachmentCounts = data.length
      ? await this.prisma.mediaAsset.groupBy({
          by: ['claimedById'],
          where: {
            claimedByType: 'QUOTE_REQUEST',
            claimedById: { in: data.map((row) => row.id) },
          },
          _count: { _all: true },
        })
      : [];
    const attachmentCountByQuote = new Map(
      attachmentCounts.flatMap((row) =>
        row.claimedById ? [[row.claimedById, row._count._all] as const] : [],
      ),
    );
    return {
      data: data.map((row) => ({ ...row, attachmentCount: attachmentCountByQuote.get(row.id) ?? 0 })),
      meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) },
    };
  }

  private bookingOrder(query: AdminListQueryDto): Prisma.ServiceRequestOrderByWithRelationInput {
    const direction = query.sortDirection;
    const safe: Record<string, Prisma.ServiceRequestOrderByWithRelationInput> = {
      reference: { reference: direction },
      status: { status: direction },
      scheduledStart: { scheduledStart: direction },
      grandTotalPaise: { grandTotalPaise: direction },
      createdAt: { createdAt: direction },
      updatedAt: { updatedAt: direction },
    };
    return query.sortBy && safe[query.sortBy] ? safe[query.sortBy] : { createdAt: 'desc' };
  }

  private quoteOrder(query: AdminListQueryDto): Prisma.QuoteRequestOrderByWithRelationInput {
    const direction = query.sortDirection;
    const safe: Record<string, Prisma.QuoteRequestOrderByWithRelationInput> = {
      reference: { reference: direction },
      status: { status: direction },
      createdAt: { createdAt: direction },
      updatedAt: { updatedAt: direction },
    };
    return query.sortBy && safe[query.sortBy] ? safe[query.sortBy] : { createdAt: 'desc' };
  }
}
