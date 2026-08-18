import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AccountStatus, PaymentStatus, Prisma, ReconciliationStatus, SystemRole } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { PUBLIC_SETTINGS_KEY, publicSettingsDefaults } from '../platform/runtime-settings.service';
import { environment } from '../config/env';
import {
  AdminListQueryDto,
  CreateSystemUserDto,
  ReconcilePaymentDto,
  UpdateAdminSettingsDto,
  UpdateCustomerDto,
  UpdateSystemUserDto,
} from './admin.dto';
import { AuditService } from './audit.service';
import { AdminSystemService } from '../admin-system/admin-system.service';

@Injectable()
export class SystemAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly adminSystem: AdminSystemService,
  ) {}

  async users(query: AdminListQueryDto) {
    const where: Prisma.SystemUserWhereInput = {
      deletedAt: null,
      ...(query.accountStatus
        ? { status: query.accountStatus }
        : query.active === undefined
          ? {}
          : { status: query.active ? AccountStatus.ACTIVE : { not: AccountStatus.ACTIVE } }),
      ...(query.systemRole ? { roles: { some: { role: { name: query.systemRole } } } } : {}),
      ...(query.search
        ? { OR: [{ name: { contains: query.search } }, { mobile: { contains: query.search } }, { email: { contains: query.search } }] }
        : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.systemUser.count({ where }),
      this.prisma.systemUser.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: this.userOrder(query),
        include: { roles: { include: { role: { include: { permissions: true } } } }, employee: true },
      }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) } };
  }

  async createUser(actorId: string, dto: CreateSystemUserDto) {
    this.assertAdministrativeRoles(dto.roles);
    const roles = await this.prisma.role.findMany({ where: { name: { in: [...new Set(dto.roles)] }, active: true } });
    if (roles.length !== new Set(dto.roles).size) throw new BadRequestException({ code: 'INVALID_ROLE', message: 'One or more roles are unavailable.' });
    const user = await this.prisma.systemUser.create({
      data: {
        name: dto.name,
        mobile: dto.mobile,
        email: dto.email,
        roles: { create: roles.map((role) => ({ roleId: role.id })) },
      },
      include: { roles: { include: { role: true } } },
    });
    await this.audit.record({ userId: actorId, action: 'SYSTEM_USER_CREATED', entityType: 'SystemUser', entityId: user.id, newValue: user });
    return user;
  }

  async user(id: string) {
    const user = await this.prisma.systemUser.findFirst({
      where: { id, deletedAt: null },
      include: {
        roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } },
        employee: true,
      },
    });
    if (!user) throw new NotFoundException({ code: 'SYSTEM_USER_NOT_FOUND', message: 'System user not found.' });
    return user;
  }

  async updateUser(actorId: string, id: string, dto: UpdateSystemUserDto) {
    const previous = await this.prisma.systemUser.findFirst({
      where: { id, deletedAt: null },
      include: { roles: { include: { role: true } } },
    });
    if (!previous) throw new NotFoundException({ code: 'SYSTEM_USER_NOT_FOUND', message: 'System user not found.' });
    if (dto.roles) this.assertAdministrativeRoles(dto.roles);
    if (dto.status !== undefined && actorId === id && dto.status !== AccountStatus.ACTIVE) {
      throw new BadRequestException({
        code: 'SELF_DEACTIVATION_FORBIDDEN',
        message: 'You cannot make your own account unavailable.',
      });
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.systemUser.update({
        where: { id },
        data: { name: dto.name, mobile: dto.mobile, email: dto.email, status: dto.status },
        include: { roles: { include: { role: true } } },
      });
      if (dto.status !== undefined && dto.status !== previous.status) {
        await tx.refreshSession.updateMany({
          where: { subjectId: id, actorType: 'SYSTEM_USER', revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return user;
    });
    const withRoles = dto.roles
      ? await this.adminSystem.replaceUserRoles(actorId, id, { roles: dto.roles })
      : updated;
    await this.audit.record({ userId: actorId, action: 'SYSTEM_USER_UPDATED', entityType: 'SystemUser', entityId: id, previousValue: previous, newValue: updated });
    return withRoles;
  }

  async deactivateUser(actorId: string, id: string) {
    if (actorId === id) throw new BadRequestException({ code: 'SELF_DEACTIVATION_FORBIDDEN', message: 'You cannot deactivate your own account.' });
    const previous = await this.prisma.systemUser.findFirst({
      where: { id, deletedAt: null },
      include: { roles: { include: { role: true } } },
    });
    if (!previous) throw new NotFoundException({ code: 'SYSTEM_USER_NOT_FOUND', message: 'System user not found.' });
    if (previous.roles.some(({ role }) => role.name === SystemRole.SUPER_ADMIN && role.active)) {
      const activeSuperAdmins = await this.prisma.systemUser.count({
        where: {
          status: AccountStatus.ACTIVE,
          deletedAt: null,
          roles: { some: { role: { name: SystemRole.SUPER_ADMIN, active: true } } },
        },
      });
      if (activeSuperAdmins <= 1) {
        throw new BadRequestException({
          code: 'LAST_SUPER_ADMIN_REQUIRED',
          message: 'At least one active system user must retain SUPER_ADMIN.',
        });
      }
    }
    const now = new Date();
    const updated = await this.prisma.$transaction(async (tx) => {
      const user = await tx.systemUser.update({
        where: { id },
        data: { status: AccountStatus.INACTIVE, deletedAt: now },
      });
      await tx.refreshSession.updateMany({
        where: { subjectId: id, actorType: 'SYSTEM_USER', revokedAt: null },
        data: { revokedAt: now },
      });
      return user;
    });
    await this.audit.record({ userId: actorId, action: 'SYSTEM_USER_DEACTIVATED', entityType: 'SystemUser', entityId: id, previousValue: previous, newValue: updated });
    return { deactivated: true };
  }

  async customers(query: AdminListQueryDto) {
    const where: Prisma.CustomerWhereInput = {
      deletedAt: null,
      ...(query.accountStatus
        ? { status: query.accountStatus }
        : query.active === undefined
          ? {}
          : { status: query.active ? AccountStatus.ACTIVE : { not: AccountStatus.ACTIVE } }),
      ...(query.search
        ? { OR: [{ name: { contains: query.search } }, { mobile: { contains: query.search } }, { email: { contains: query.search } }] }
        : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.customer.count({ where }),
      this.prisma.customer.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: this.customerOrder(query),
        include: { addresses: { where: { deletedAt: null } }, _count: { select: { serviceRequests: true, quoteRequests: true } } },
      }),
    ]);
    const customerIds = data.map((row) => row.id);
    const [payments, latestBookings] = customerIds.length
      ? await Promise.all([
          this.prisma.payment.groupBy({
            by: ['customerId'],
            where: { customerId: { in: customerIds }, status: PaymentStatus.CAPTURED },
            _sum: { amountPaise: true },
          }),
          this.prisma.serviceRequest.findMany({
            where: { customerId: { in: customerIds } },
            orderBy: { createdAt: 'desc' },
            select: { customerId: true, createdAt: true },
          }),
        ])
      : [[], []];
    const lifetimeByCustomer = new Map(payments.map((row) => [row.customerId, row._sum.amountPaise ?? 0]));
    const lastBookingByCustomer = new Map<string, Date>();
    latestBookings.forEach((row) => {
      if (!lastBookingByCustomer.has(row.customerId)) lastBookingByCustomer.set(row.customerId, row.createdAt);
    });
    return {
      data: data.map((row) => ({
        ...row,
        lifetimeValuePaise: lifetimeByCustomer.get(row.id) ?? 0,
        lastBookingAt: lastBookingByCustomer.get(row.id) ?? null,
      })),
      meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) },
    };
  }

  async customer(id: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, deletedAt: null },
      include: {
        addresses: { where: { deletedAt: null } },
        serviceRequests: { orderBy: { createdAt: 'desc' }, take: 20 },
        quoteRequests: { orderBy: { createdAt: 'desc' }, take: 20 },
        payments: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!customer) throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND', message: 'Customer not found.' });
    return customer;
  }

  async updateCustomer(actorId: string, id: string, dto: UpdateCustomerDto) {
    const previous = await this.prisma.customer.findFirst({ where: { id, deletedAt: null } });
    if (!previous) throw new NotFoundException({ code: 'CUSTOMER_NOT_FOUND', message: 'Customer not found.' });
    const updated = await this.prisma.customer.update({
      where: { id },
      data: { name: dto.name, email: dto.email, status: dto.status },
    });
    await this.audit.record({
      userId: actorId,
      action: 'CUSTOMER_UPDATED',
      entityType: 'Customer',
      entityId: id,
      previousValue: previous,
      newValue: updated,
    });
    return updated;
  }

  async payments(query: AdminListQueryDto) {
    const where: Prisma.PaymentWhereInput = {
      ...(query.paymentStatus ? { status: query.paymentStatus } : {}),
      ...(query.paymentMethod ? { method: query.paymentMethod } : {}),
      ...(query.reconciliationStatus ? { reconciliationStatus: query.reconciliationStatus } : {}),
      ...(query.search
        ? {
            OR: [
              { reference: { contains: query.search } },
              { providerTransactionId: { contains: query.search } },
              { serviceRequest: { reference: { contains: query.search } } },
              { customer: { name: { contains: query.search } } },
              { customer: { mobile: { contains: query.search } } },
            ],
          }
        : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: this.paymentOrder(query),
        include: {
          customer: { select: { id: true, name: true, mobile: true } },
          serviceRequest: { select: { id: true, reference: true, status: true } },
          refunds: { orderBy: { createdAt: 'desc' } },
        },
      }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) } };
  }

  async reconcilePayment(actorId: string, id: string, dto: ReconcilePaymentDto) {
    const previous = await this.prisma.payment.findUnique({ where: { id } });
    if (!previous) throw new NotFoundException({ code: 'PAYMENT_NOT_FOUND', message: 'Payment not found.' });
    if (previous.status !== PaymentStatus.CAPTURED) {
      throw new BadRequestException({
        code: 'PAYMENT_NOT_CAPTURED',
        message: 'Only captured payments can be marked as reconciled.',
      });
    }
    if (previous.reconciliationStatus === ReconciliationStatus.MATCHED) return previous;
    const currentMetadata =
      previous.providerMetadata && typeof previous.providerMetadata === 'object' && !Array.isArray(previous.providerMetadata)
        ? previous.providerMetadata as Prisma.JsonObject
        : {};
    const updated = await this.prisma.payment.update({
      where: { id },
      data: {
        reconciliationStatus: ReconciliationStatus.MATCHED,
        providerMetadata: this.json({
          ...currentMetadata,
          reconciliation: {
            settlementReference: dto.settlementReference,
            note: dto.note ?? null,
            reconciledByUserId: actorId,
            reconciledAt: new Date().toISOString(),
          },
        }),
      },
    });
    await this.audit.record({
      userId: actorId,
      action: 'PAYMENT_RECONCILED',
      entityType: 'Payment',
      entityId: id,
      previousValue: previous,
      newValue: updated,
    });
    return updated;
  }

  async notifications(query: AdminListQueryDto) {
    const where: Prisma.NotificationWhereInput = {
      ...(query.notificationStatus ? { status: query.notificationStatus } : {}),
      ...(query.notificationChannel ? { channel: query.notificationChannel } : {}),
      ...(query.search
        ? {
            OR: [
              { event: { contains: query.search } },
              { title: { contains: query.search } },
              { body: { contains: query.search } },
              { recipientId: { contains: query.search } },
              { customer: { name: { contains: query.search } } },
            ],
          }
        : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.notification.count({ where }),
      this.prisma.notification.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: this.notificationOrder(query),
        include: {
          customer: { select: { id: true, name: true, mobile: true } },
          attempts: { orderBy: { attemptNumber: 'desc' } },
        },
      }),
    ]);
    return { data, meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) } };
  }

  async notification(id: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, name: true, mobile: true } },
        attempts: { orderBy: { attemptNumber: 'desc' } },
      },
    });
    if (!notification) {
      throw new NotFoundException({
        code: 'NOTIFICATION_NOT_FOUND',
        message: 'Notification not found.',
      });
    }
    return notification;
  }

  async settings() {
    const stored = await this.prisma.systemSetting.findUnique({ where: { key: PUBLIC_SETTINGS_KEY } });
    const storedValue =
      stored?.value && typeof stored.value === 'object' && !Array.isArray(stored.value)
        ? stored.value as Prisma.JsonObject
        : {};
    const config = environment();
    return {
      ...publicSettingsDefaults,
      ...storedValue,
      timezone: config.defaultTimezone,
      currency: 'INR',
      otpExpiryMinutes: String(Math.max(1, Math.round(config.otpExpirySeconds / 60))),
      otpMaxAttempts: String(config.otpMaxAttempts),
      otpResendSeconds: String(config.otpResendCooldownSeconds),
      paymentProvider: process.env.PAYMENT_PROVIDER ?? 'development',
      mapsProvider: process.env.GOOGLE_MAPS_SERVER_API_KEY?.trim() ? 'google' : 'not_configured',
      providerModesReadOnly: true,
    };
  }

  async updateSettings(actorId: string, dto: UpdateAdminSettingsDto) {
    const numericRules: Array<[keyof UpdateAdminSettingsDto, number, number]> = [
      ['slotDuration', 15, 1440],
      ['bookingLeadMinutes', 0, 10080],
      ['bookingWindowDays', 1, 365],
      ['cancellationHours', 0, 720],
      ['quotationExpiryDays', 1, 365],
    ];
    numericRules.forEach(([key, minimum, maximum]) => {
      const raw = dto[key];
      if (raw === undefined) return;
      const value = Number(raw);
      if (!Number.isInteger(value) || value < minimum || value > maximum) {
        throw new BadRequestException({
          code: 'SETTING_OUT_OF_RANGE',
          message: `${String(key)} must be between ${minimum} and ${maximum}.`,
        });
      }
    });
    const previous = await this.prisma.systemSetting.findUnique({ where: { key: PUBLIC_SETTINGS_KEY } });
    const previousValue =
      previous?.value && typeof previous.value === 'object' && !Array.isArray(previous.value)
        ? previous.value as Prisma.JsonObject
        : {};
    const value = { ...publicSettingsDefaults, ...previousValue, ...dto };
    const updated = await this.prisma.systemSetting.upsert({
      where: { key: PUBLIC_SETTINGS_KEY },
      create: {
        key: PUBLIC_SETTINGS_KEY,
        value: this.json(value),
        description: 'Allowlisted non-secret business settings managed by the admin console.',
      },
      update: { value: this.json(value) },
    });
    await this.audit.record({
      userId: actorId,
      action: 'PUBLIC_SETTINGS_UPDATED',
      entityType: 'SystemSetting',
      entityId: updated.id,
      previousValue: previous,
      newValue: updated,
    });
    return this.settings();
  }

  async auditLogs(query: AdminListQueryDto, entityType?: string) {
    const where: Prisma.AuditLogWhereInput = {
      ...(entityType ? { entityType } : {}),
      ...(query.search ? { OR: [{ action: { contains: query.search } }, { entityId: { contains: query.search } }] } : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { createdAt: query.sortDirection },
        include: { user: { select: { id: true, name: true, mobile: true, roles: { include: { role: true } } } } },
      }),
    ]);
    return {
      data: data.map((row) => ({
        ...row,
        actorRole: row.user?.roles[0]?.role.name ?? null,
        summary: row.action.replaceAll('_', ' '),
      })),
      meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) },
    };
  }

  async auditLog(id: string) {
    const row = await this.prisma.auditLog.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            mobile: true,
            roles: { include: { role: true } },
          },
        },
      },
    });
    if (!row) {
      throw new NotFoundException({
        code: 'AUDIT_LOG_NOT_FOUND',
        message: 'Audit event not found.',
      });
    }
    return {
      ...row,
      actorRole: row.user?.roles[0]?.role.name ?? null,
      summary: row.action.replaceAll('_', ' '),
    };
  }

  private assertAdministrativeRoles(roles: SystemRole[]): void {
    if (!roles.length) throw new BadRequestException({ code: 'ROLE_REQUIRED', message: 'Assign at least one role.' });
    const workforceRoles: SystemRole[] = [
      SystemRole.EMPLOYEE,
      SystemRole.SERVICE_PROFESSIONAL,
      SystemRole.CONTRACTOR,
    ];
    if (roles.some((role) => workforceRoles.includes(role))) {
      throw new BadRequestException({
        code: 'USE_EMPLOYEE_ENDPOINT',
        message: 'Create workforce users through the employee endpoint so an employee profile is created atomically.',
      });
    }
  }

  private userOrder(query: AdminListQueryDto): Prisma.SystemUserOrderByWithRelationInput {
    const direction = query.sortDirection;
    const safe: Record<string, Prisma.SystemUserOrderByWithRelationInput> = {
      name: { name: direction },
      mobile: { mobile: direction },
      status: { status: direction },
      createdAt: { createdAt: direction },
      updatedAt: { updatedAt: direction },
      lastLoginAt: { lastLoginAt: direction },
    };
    return query.sortBy && safe[query.sortBy] ? safe[query.sortBy] : { createdAt: 'desc' };
  }

  private customerOrder(query: AdminListQueryDto): Prisma.CustomerOrderByWithRelationInput {
    const direction = query.sortDirection;
    const safe: Record<string, Prisma.CustomerOrderByWithRelationInput> = {
      name: { name: direction },
      mobile: { mobile: direction },
      status: { status: direction },
      createdAt: { createdAt: direction },
      updatedAt: { updatedAt: direction },
      lastLoginAt: { lastLoginAt: direction },
    };
    return query.sortBy && safe[query.sortBy] ? safe[query.sortBy] : { createdAt: 'desc' };
  }

  private paymentOrder(query: AdminListQueryDto): Prisma.PaymentOrderByWithRelationInput {
    const direction = query.sortDirection;
    const safe: Record<string, Prisma.PaymentOrderByWithRelationInput> = {
      reference: { reference: direction },
      amountPaise: { amountPaise: direction },
      status: { status: direction },
      createdAt: { createdAt: direction },
    };
    return query.sortBy && safe[query.sortBy] ? safe[query.sortBy] : { createdAt: 'desc' };
  }

  private notificationOrder(query: AdminListQueryDto): Prisma.NotificationOrderByWithRelationInput {
    const direction = query.sortDirection;
    const safe: Record<string, Prisma.NotificationOrderByWithRelationInput> = {
      event: { event: direction },
      channel: { channel: direction },
      status: { status: direction },
      createdAt: { createdAt: direction },
    };
    return query.sortBy && safe[query.sortBy] ? safe[query.sortBy] : { createdAt: 'desc' };
  }

  private json(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }
}
