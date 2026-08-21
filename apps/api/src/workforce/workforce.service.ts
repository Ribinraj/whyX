import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  ActorType,
  AdditionalWorkStatus,
  AssignmentStatus,
  EmployeeApprovalStatus,
  EmploymentType,
  MediaClaimType,
  NotificationChannel,
  NotificationStatus,
  Prisma,
  ServiceRequestStatus,
  SystemRole,
} from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { BookingsService, bookingDetailInclude } from '../bookings/bookings.service';
import {
  assertMediaAssetClaimable,
  mediaClaimRace,
  purposeForServicePhoto,
} from '../media/media-claim.guard';
import { PrismaService } from '../prisma/prisma.service';
import {
  AddPhotoDto,
  AdditionalWorkDecisionDto,
  AssignEmployeeDto,
  CreateAdditionalWorkDto,
  CreateEmployeeDto,
  EmployeeRegistrationApprovalDto,
  EmployeeRegistrationDecisionDto,
  EmployeeRegistrationSearchDto,
  EmployeeSearchDto,
  RegisterEmployeeDto,
  UpdateEmployeeDto,
} from './workforce.dto';

@Injectable()
export class WorkforceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bookings: BookingsService,
  ) {}

  async listEmployees(query: EmployeeSearchDto) {
    const requiredServiceIds = [...new Set([
      ...(query.serviceId ? [query.serviceId] : []),
      ...(query.serviceIds ?? []),
    ])];
    const eligibilityFilters: Prisma.EmployeeWhereInput[] = [];
    if (query.pincode) {
      eligibilityFilters.push({
        OR: [
          { pincode: { code: query.pincode } },
          { city: { pincodes: { some: { code: query.pincode, active: true } } } },
        ],
      });
    }
    eligibilityFilters.push(
      ...requiredServiceIds.map((serviceId) => ({ services: { some: { serviceId } } })),
    );
    if (query.search) {
      eligibilityFilters.push({
        OR: [
          { employeeCode: { contains: query.search } },
          { systemUser: { name: { contains: query.search } } },
          { systemUser: { mobile: { contains: query.search } } },
        ],
      });
    }
    const where: Prisma.EmployeeWhereInput = {
      active: query.active ?? true,
      ...(query.available === undefined ? {} : { available: query.available }),
      ...(query.employmentType ? { employmentType: query.employmentType } : {}),
      ...(eligibilityFilters.length ? { AND: eligibilityFilters } : {}),
    };
    const direction = query.sortDirection;
    const safeOrder: Record<string, Prisma.EmployeeOrderByWithRelationInput> = {
      employeeCode: { employeeCode: direction },
      employmentType: { employmentType: direction },
      createdAt: { createdAt: direction },
      updatedAt: { updatedAt: direction },
      available: { available: direction },
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.employee.count({ where }),
      this.prisma.employee.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: query.sortBy && safeOrder[query.sortBy] ? safeOrder[query.sortBy] : { employeeCode: 'asc' },
        include: {
          systemUser: { select: { id: true, name: true, mobile: true, email: true, status: true } },
          pincode: { select: { code: true, locality: true } },
          city: { select: { name: true } },
          services: { include: { service: { select: { id: true, name: true, code: true } } } },
          skills: { include: { skill: true } },
          _count: {
            select: {
              assignments: { where: { status: AssignmentStatus.ACTIVE } },
            },
          },
        },
      }),
    ]);
    return {
      data,
      meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) },
    };
  }

  async createEmployee(dto: CreateEmployeeDto) {
    const roleName = dto.employmentType === EmploymentType.THIRD_PARTY ? SystemRole.CONTRACTOR : SystemRole.EMPLOYEE;
    const role = await this.prisma.role.findUniqueOrThrow({ where: { name: roleName } });
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.systemUser.create({
        data: {
          name: dto.name,
          mobile: dto.mobile,
          email: dto.email,
          status: dto.active === false ? AccountStatus.INACTIVE : AccountStatus.ACTIVE,
          roles: { create: { roleId: role.id } },
        },
      });
      return tx.employee.create({
        data: {
          systemUserId: user.id,
          employeeCode: dto.employeeCode,
          employmentType: dto.employmentType,
          cityId: dto.cityId,
          pincodeId: dto.pincodeId,
          available: dto.available ?? true,
          active: dto.active ?? true,
          approvalStatus: EmployeeApprovalStatus.APPROVED,
          approvedAt: new Date(),
          payoutRule: dto.payoutRule === undefined ? undefined : this.json(dto.payoutRule),
          services: dto.serviceIds?.length
            ? { create: [...new Set(dto.serviceIds)].map((serviceId) => ({ serviceId })) }
            : undefined,
        },
        include: { systemUser: true, services: { include: { service: true } } },
      });
    });
  }

  async registerEmployee(dto: RegisterEmployeeDto) {
    const existingUser = await this.prisma.systemUser.findUnique({
      where: { mobile: dto.mobile },
      include: { employee: true },
    });
    if (existingUser?.employee?.approvalStatus === EmployeeApprovalStatus.PENDING) {
      throw new ConflictException({
        code: 'EMPLOYEE_REGISTRATION_PENDING',
        message: 'Your registration is already waiting for WhyX approval.',
      });
    }
    if (existingUser?.employee?.approvalStatus === EmployeeApprovalStatus.APPROVED) {
      throw new ConflictException({
        code: 'EMPLOYEE_ALREADY_EXISTS',
        message: 'An approved employee account already exists for this mobile number. Sign in instead.',
      });
    }
    if (existingUser) {
      throw new ConflictException({
        code: 'SYSTEM_USER_MOBILE_EXISTS',
        message: 'This mobile number is already linked to a WhyX system account.',
      });
    }

    const employeeCode = await this.employeeCodeForRegistration();
    const roleName = SystemRole.EMPLOYEE;
    const role = await this.prisma.role.findUniqueOrThrow({ where: { name: roleName } });
    const now = new Date();
    const registration = await this.prisma.$transaction(async (tx) => {
      const user = await tx.systemUser.create({
        data: {
          name: dto.name.trim(),
          mobile: dto.mobile,
          email: dto.email,
          status: AccountStatus.INACTIVE,
          roles: { create: { roleId: role.id } },
        },
      });
      const employee = await tx.employee.create({
        data: {
          systemUserId: user.id,
          employeeCode,
          employmentType: EmploymentType.IN_HOUSE,
          cityId: dto.cityId,
          pincodeId: dto.pincodeId,
          available: false,
          active: false,
          approvalStatus: EmployeeApprovalStatus.PENDING,
          approvalRequestedAt: now,
          services: dto.serviceIds?.length
            ? { create: [...new Set(dto.serviceIds)].map((serviceId) => ({ serviceId })) }
            : undefined,
        },
        include: {
          systemUser: { select: { id: true, name: true, mobile: true, email: true, status: true } },
          pincode: { select: { code: true, locality: true } },
          city: { select: { name: true } },
          services: { include: { service: { select: { id: true, name: true, code: true } } } },
        },
      });
      await this.notifyRegistrationAdmins(tx, employee.id, user.name, user.mobile);
      return employee;
    });

    return {
      id: registration.id,
      employeeCode: registration.employeeCode,
      approvalStatus: registration.approvalStatus,
      submittedAt: registration.approvalRequestedAt,
    };
  }

  async listRegistrations(query: EmployeeRegistrationSearchDto) {
    const where: Prisma.EmployeeWhereInput = {
      approvalStatus: EmployeeApprovalStatus.PENDING,
      deletedAt: null,
      ...(query.employmentType ? { employmentType: query.employmentType } : {}),
      ...(query.search
        ? {
            OR: [
              { employeeCode: { contains: query.search } },
              { systemUser: { name: { contains: query.search } } },
              { systemUser: { mobile: { contains: query.search } } },
            ],
          }
        : {}),
    };
    const [total, data] = await this.prisma.$transaction([
      this.prisma.employee.count({ where }),
      this.prisma.employee.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: { approvalRequestedAt: 'desc' },
        include: {
          systemUser: { select: { id: true, name: true, mobile: true, email: true, status: true } },
          pincode: { select: { code: true, locality: true } },
          city: { select: { name: true } },
          services: { include: { service: { select: { id: true, name: true, code: true } } } },
          skills: { include: { skill: true } },
        },
      }),
    ]);
    return {
      data,
      meta: { page: query.page, pageSize: query.pageSize, total, pageCount: Math.ceil(total / query.pageSize) },
    };
  }

  async approveRegistration(principal: AuthPrincipal, id: string, dto: EmployeeRegistrationApprovalDto) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, deletedAt: null },
      include: { systemUser: true },
    });
    if (!employee) throw new NotFoundException({ code: 'EMPLOYEE_NOT_FOUND', message: 'Employee not found.' });
    if (employee.approvalStatus !== EmployeeApprovalStatus.PENDING) {
      throw new ConflictException({
        code: 'EMPLOYEE_REGISTRATION_ALREADY_DECIDED',
        message: 'This registration has already been decided.',
      });
    }
    const employeeCode = dto.employeeCode.trim().toUpperCase();
    if (!employeeCode) {
      throw new BadRequestException({
        code: 'EMPLOYEE_CODE_REQUIRED',
        message: 'Employee code is required before approval.',
      });
    }
    const existingCode = await this.prisma.employee.findFirst({
      where: { employeeCode, id: { not: id }, deletedAt: null },
      select: { id: true },
    });
    if (existingCode) {
      throw new ConflictException({
        code: 'EMPLOYEE_CODE_EXISTS',
        message: 'Another employee already uses this employee code.',
      });
    }
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.systemUser.update({
        where: { id: employee.systemUserId },
        data: { status: AccountStatus.ACTIVE },
      }),
      this.prisma.employee.update({
        where: { id },
        data: {
          employeeCode,
          active: true,
          available: true,
          approvalStatus: EmployeeApprovalStatus.APPROVED,
          approvedAt: now,
          approvedByUserId: principal.subject,
          rejectedAt: null,
          rejectedByUserId: null,
          approvalNote: dto.note,
        },
      }),
      this.prisma.auditLog.create({
        data: {
          userId: principal.subject,
          action: 'EMPLOYEE_REGISTRATION_APPROVED',
          entityType: 'Employee',
          entityId: id,
          newValue: { approved: true, employeeCode, note: dto.note ?? null },
        },
      }),
    ]);
    return this.listRegistrations({ page: 1, pageSize: 20, sortDirection: 'asc' });
  }

  async rejectRegistration(principal: AuthPrincipal, id: string, dto: EmployeeRegistrationDecisionDto) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, deletedAt: null },
      include: { systemUser: true },
    });
    if (!employee) throw new NotFoundException({ code: 'EMPLOYEE_NOT_FOUND', message: 'Employee not found.' });
    if (employee.approvalStatus !== EmployeeApprovalStatus.PENDING) {
      throw new ConflictException({
        code: 'EMPLOYEE_REGISTRATION_ALREADY_DECIDED',
        message: 'This registration has already been decided.',
      });
    }
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.systemUser.update({
        where: { id: employee.systemUserId },
        data: { status: AccountStatus.INACTIVE },
      }),
      this.prisma.employee.update({
        where: { id },
        data: {
          active: false,
          available: false,
          approvalStatus: EmployeeApprovalStatus.REJECTED,
          rejectedAt: now,
          rejectedByUserId: principal.subject,
          approvedAt: null,
          approvedByUserId: null,
          approvalNote: dto.note,
        },
      }),
      this.prisma.auditLog.create({
        data: {
          userId: principal.subject,
          action: 'EMPLOYEE_REGISTRATION_REJECTED',
          entityType: 'Employee',
          entityId: id,
          newValue: { approved: false, rejected: true, note: dto.note ?? null },
        },
      }),
    ]);
    return this.listRegistrations({ page: 1, pageSize: 20, sortDirection: 'asc' });
  }

  async employee(id: string) {
    const employee = await this.prisma.employee.findFirst({
      where: { id, deletedAt: null },
      include: {
        systemUser: { include: { roles: { include: { role: true } } } },
        pincode: { include: { city: { include: { state: true } } } },
        city: true,
        services: { include: { service: { include: { category: true } } } },
        skills: { include: { skill: true } },
        assignments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { serviceRequest: { select: { id: true, reference: true, status: true } } },
        },
      },
    });
    if (!employee) throw new NotFoundException({ code: 'EMPLOYEE_NOT_FOUND', message: 'Employee not found.' });
    return employee;
  }

  async updateEmployee(id: string, dto: UpdateEmployeeDto) {
    const employee = await this.prisma.employee.findUnique({ where: { id } });
    if (!employee) throw new NotFoundException({ code: 'EMPLOYEE_NOT_FOUND', message: 'Employee not found.' });
    if (dto.active === false) {
      const activeAssignments = await this.prisma.serviceRequestAssignment.count({
        where: { employeeId: id, status: AssignmentStatus.ACTIVE },
      });
      if (activeAssignments) {
        throw new BadRequestException({ code: 'EMPLOYEE_HAS_ACTIVE_JOBS', message: 'Reassign active jobs before deactivating this employee.' });
      }
    }
    return this.prisma.$transaction(async (tx) => {
      if (dto.name || dto.mobile || dto.email !== undefined || dto.active !== undefined) {
        await tx.systemUser.update({
          where: { id: employee.systemUserId },
          data: {
            name: dto.name,
            mobile: dto.mobile,
            email: dto.email,
            status:
              dto.active === undefined
                ? undefined
                : dto.active
                  ? AccountStatus.ACTIVE
                  : AccountStatus.INACTIVE,
          },
        });
      }
      if (dto.serviceIds) {
        await tx.employeeService.deleteMany({ where: { employeeId: id } });
        if (dto.serviceIds.length) {
          await tx.employeeService.createMany({
            data: [...new Set(dto.serviceIds)].map((serviceId) => ({ employeeId: id, serviceId })),
          });
        }
      }
      return tx.employee.update({
        where: { id },
        data: {
          employeeCode: dto.employeeCode,
          employmentType: dto.employmentType,
          cityId: dto.cityId,
          pincodeId: dto.pincodeId,
          available: dto.active === false ? false : dto.available,
          active: dto.active,
          deletedAt: dto.active === undefined ? undefined : dto.active ? null : new Date(),
          payoutRule: dto.payoutRule === undefined ? undefined : this.json(dto.payoutRule),
        },
        include: { systemUser: true, services: { include: { service: true } } },
      });
    });
  }

  async deactivateEmployee(id: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id } });
    if (!employee) throw new NotFoundException({ code: 'EMPLOYEE_NOT_FOUND', message: 'Employee not found.' });
    const activeAssignments = await this.prisma.serviceRequestAssignment.count({
      where: { employeeId: id, status: AssignmentStatus.ACTIVE },
    });
    if (activeAssignments) {
      throw new BadRequestException({ code: 'EMPLOYEE_HAS_ACTIVE_JOBS', message: 'Reassign active jobs before deactivating this employee.' });
    }
    await this.prisma.$transaction([
      this.prisma.employee.update({ where: { id }, data: { active: false, available: false, deletedAt: new Date() } }),
      this.prisma.systemUser.update({ where: { id: employee.systemUserId }, data: { status: AccountStatus.INACTIVE } }),
    ]);
    return { deactivated: true };
  }

  async assign(principal: AuthPrincipal, bookingId: string, dto: AssignEmployeeDto) {
    const booking = await this.prisma.serviceRequest.findUnique({
      where: { id: bookingId },
      include: { items: true, assignments: { where: { status: AssignmentStatus.ACTIVE } } },
    });
    if (!booking) throw new NotFoundException({ code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' });
    const employee = await this.prisma.employee.findFirst({
      where: {
        id: dto.employeeId,
        active: true,
        available: true,
        OR: [{ pincodeId: booking.pincodeId }, { city: { pincodes: { some: { id: booking.pincodeId } } } }],
      },
      include: { services: true },
    });
    if (!employee) throw new BadRequestException({ code: 'EMPLOYEE_UNAVAILABLE', message: 'The employee is unavailable for this service location.' });
    const serviceIds = booking.items.map((item) => item.catalogueServiceId).filter((id): id is string => Boolean(id));
    if (serviceIds.length && !serviceIds.every((serviceId) => employee.services.some((mapping) => mapping.serviceId === serviceId))) {
      throw new BadRequestException({ code: 'EMPLOYEE_SERVICE_MISMATCH', message: 'The employee is not mapped to every booked service.' });
    }
    const active = booking.assignments[0];
    if (active?.employeeId === employee.id) return active;
    if (active && !dto.reason) {
      throw new BadRequestException({ code: 'REASSIGNMENT_REASON_REQUIRED', message: 'A reason is required when reassigning a job.' });
    }

    return this.prisma.$transaction(async (tx) => {
      if (active) {
        await tx.serviceRequestAssignment.update({
          where: { id: active.id },
          data: { status: AssignmentStatus.REASSIGNED, endedAt: new Date(), reason: dto.reason },
        });
        if (booking.status !== ServiceRequestStatus.ASSIGNED && booking.status !== ServiceRequestStatus.ON_HOLD) {
          await this.bookings.transitionWithClient(
            tx,
            booking.id,
            ServiceRequestStatus.ON_HOLD,
            ActorType.SYSTEM_USER,
            principal.subject,
            dto.reason,
            { previousEmployeeId: active.employeeId, reassignment: true },
          );
        }
        await this.bookings.transitionWithClient(
          tx,
          booking.id,
          ServiceRequestStatus.AWAITING_ASSIGNMENT,
          ActorType.SYSTEM_USER,
          principal.subject,
          dto.reason,
          { previousEmployeeId: active.employeeId },
        );
      }
      const assignment = await tx.serviceRequestAssignment.create({
        data: {
          serviceRequestId: booking.id,
          employeeId: employee.id,
          assignedByUserId: principal.subject,
          reason: dto.reason,
          status: AssignmentStatus.ACTIVE,
        },
      });
      await this.bookings.transitionWithClient(
        tx,
        booking.id,
        ServiceRequestStatus.ASSIGNED,
        ActorType.SYSTEM_USER,
        principal.subject,
        active ? 'Employee reassigned' : 'Employee assigned',
        { employeeId: employee.id, assignmentId: assignment.id },
      );
      return assignment;
    });
  }

  async myJobs(principal: AuthPrincipal, status?: ServiceRequestStatus) {
    const employee = await this.requireEmployee(principal);
    return this.prisma.serviceRequest.findMany({
      where: {
        assignments: { some: { employeeId: employee.id, status: AssignmentStatus.ACTIVE } },
        ...(status ? { status } : {}),
      },
      orderBy: { scheduledStart: 'asc' },
      include: bookingDetailInclude,
    });
  }

  async acknowledge(principal: AuthPrincipal, bookingId: string) {
    const employee = await this.requireEmployee(principal);
    const assignment = await this.prisma.serviceRequestAssignment.findFirst({
      where: { serviceRequestId: bookingId, employeeId: employee.id, status: AssignmentStatus.ACTIVE },
    });
    if (!assignment) throw new ForbiddenException({ code: 'JOB_NOT_ASSIGNED', message: 'This job is not assigned to you.' });
    return this.prisma.$transaction(async (tx) => {
      await tx.serviceRequestAssignment.update({ where: { id: assignment.id }, data: { acknowledgedAt: new Date() } });
      return this.bookings.transitionWithClient(
        tx,
        bookingId,
        ServiceRequestStatus.EMPLOYEE_ACKNOWLEDGED,
        ActorType.SYSTEM_USER,
        principal.subject,
        'Employee acknowledged assignment',
      );
    });
  }

  async addPhoto(principal: AuthPrincipal, bookingId: string, dto: AddPhotoDto) {
    await this.requireActiveAssignment(principal, bookingId);
    const purpose = purposeForServicePhoto(dto.photoType);
    return this.prisma.$transaction(async (tx) => {
      const asset = await tx.mediaAsset.findUnique({ where: { storageKey: dto.storageKey } });
      assertMediaAssetClaimable(asset, {
        uploaderType: ActorType.SYSTEM_USER,
        uploaderId: principal.subject,
        purpose,
      });

      const photo = await tx.servicePhoto.create({
        data: {
          serviceRequestId: bookingId,
          uploaderType: ActorType.SYSTEM_USER,
          uploaderId: principal.subject,
          photoType: dto.photoType,
          storageKey: asset.storageKey,
          caption: dto.caption,
          latitude: dto.latitude === undefined ? undefined : new Prisma.Decimal(dto.latitude),
          longitude: dto.longitude === undefined ? undefined : new Prisma.Decimal(dto.longitude),
          capturedAt: new Date(),
        },
      });
      const claim = await tx.mediaAsset.updateMany({
        where: {
          id: asset.id,
          uploaderType: ActorType.SYSTEM_USER,
          uploaderId: principal.subject,
          purpose,
          claimedAt: null,
        },
        data: {
          claimedByType: MediaClaimType.SERVICE_PHOTO,
          claimedById: photo.id,
          claimedAt: new Date(),
        },
      });
      if (claim.count !== 1) throw mediaClaimRace();
      return photo;
    });
  }

  async proposeAdditionalWork(principal: AuthPrincipal, bookingId: string, dto: CreateAdditionalWorkDto) {
    await this.requireActiveAssignment(principal, bookingId);
    if (!dto.items.length) throw new BadRequestException({ code: 'ADDITIONAL_WORK_ITEMS_REQUIRED', message: 'Add at least one line item.' });
    const booking = await this.prisma.serviceRequest.findUniqueOrThrow({ where: { id: bookingId } });
    if (booking.status !== ServiceRequestStatus.WORK_IN_PROGRESS) {
      throw new BadRequestException({ code: 'ADDITIONAL_WORK_NOT_ALLOWED', message: 'Additional work can only be proposed while work is in progress.' });
    }
    const lines = dto.items.map((item) => {
      const subtotal = item.quantity * item.unitPricePaise;
      const tax = Math.round((subtotal * item.taxRateBps) / 10_000);
      return { ...item, lineTotalPaise: subtotal + tax, subtotal, tax };
    });
    const subtotalPaise = lines.reduce((sum, item) => sum + item.subtotal, 0);
    const taxPaise = lines.reduce((sum, item) => sum + item.tax, 0);
    const totalPaise = subtotalPaise + taxPaise;
    return this.prisma.$transaction(async (tx) => {
      const proposal = await tx.additionalWorkRequest.create({
        data: {
          serviceRequestId: bookingId,
          proposedByUserId: principal.subject,
          description: dto.description,
          subtotalPaise,
          taxPaise,
          totalPaise,
          photos: dto.photos ?? [],
          items: {
            create: lines.map(({ subtotal: _subtotal, tax: _tax, ...item }) => item),
          },
        },
        include: { items: true },
      });
      await this.bookings.transitionWithClient(
        tx,
        bookingId,
        ServiceRequestStatus.ADDITIONAL_WORK_APPROVAL_PENDING,
        ActorType.SYSTEM_USER,
        principal.subject,
        'Additional work approval requested',
        { additionalWorkRequestId: proposal.id },
      );
      return proposal;
    });
  }

  async decideAdditionalWork(
    principal: AuthPrincipal,
    bookingId: string,
    additionalWorkId: string,
    dto: AdditionalWorkDecisionDto,
  ) {
    if (principal.actorType !== ActorType.CUSTOMER) throw new ForbiddenException();
    return this.prisma.$transaction(async (tx) => {
      const lockedBooking = await tx.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`SELECT \`id\` FROM \`service_requests\` WHERE \`id\` = ${bookingId} AND \`customer_id\` = ${principal.subject} FOR UPDATE`,
      );
      if (!lockedBooking.length) {
        throw new NotFoundException({ code: 'BOOKING_NOT_FOUND', message: 'Booking not found.' });
      }
      const lockedProposal = await tx.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`SELECT \`id\` FROM \`additional_work_requests\` WHERE \`id\` = ${additionalWorkId} AND \`service_request_id\` = ${bookingId} FOR UPDATE`,
      );
      if (!lockedProposal.length) {
        throw new NotFoundException({ code: 'ADDITIONAL_WORK_NOT_FOUND', message: 'Additional work proposal not found.' });
      }
      const proposal = await tx.additionalWorkRequest.findUnique({
        where: { id: additionalWorkId },
        include: { items: true, approvals: true },
      });
      if (!proposal || proposal.serviceRequestId !== bookingId) {
        throw new NotFoundException({ code: 'ADDITIONAL_WORK_NOT_FOUND', message: 'Additional work proposal not found.' });
      }
      const decidedStatus = dto.approved ? AdditionalWorkStatus.APPROVED : AdditionalWorkStatus.REJECTED;
      if (proposal.status !== AdditionalWorkStatus.PROPOSED) {
        if (proposal.status === decidedStatus) return proposal;
        throw new ConflictException({
          code: 'ADDITIONAL_WORK_ALREADY_DECIDED',
          message: `Additional work was already ${proposal.status.toLowerCase()}.`,
          details: { status: proposal.status },
        });
      }
      const decision = await tx.additionalWorkRequest.updateMany({
        where: { id: proposal.id, serviceRequestId: bookingId, status: AdditionalWorkStatus.PROPOSED },
        data: { status: decidedStatus },
      });
      if (decision.count !== 1) {
        throw new ConflictException({
          code: 'ADDITIONAL_WORK_DECISION_CONFLICT',
          message: 'The additional-work decision changed concurrently. Refresh and try again.',
        });
      }
      await tx.additionalWorkApproval.create({
        data: {
          additionalWorkRequestId: proposal.id,
          approved: dto.approved,
          actorType: ActorType.CUSTOMER,
          actorId: principal.subject,
          reason: dto.reason,
        },
      });
      if (dto.approved) {
        await tx.serviceRequest.update({
          where: { id: bookingId },
          data: {
            additionalWorkPaise: { increment: proposal.totalPaise },
            grandTotalPaise: { increment: proposal.totalPaise },
          },
        });
      }
      await this.bookings.transitionWithClient(
        tx,
        bookingId,
        ServiceRequestStatus.WORK_IN_PROGRESS,
        ActorType.CUSTOMER,
        principal.subject,
        dto.approved ? 'Additional work approved' : 'Additional work rejected',
        { additionalWorkRequestId: proposal.id, approved: dto.approved },
      );
      return tx.additionalWorkRequest.findUniqueOrThrow({
        where: { id: proposal.id },
        include: { items: true, approvals: true },
      });
    });
  }

  async assertPhotoRequirements(principal: AuthPrincipal, bookingId: string, to: ServiceRequestStatus): Promise<void> {
    await this.requireActiveAssignment(principal, bookingId);
    if (to === ServiceRequestStatus.SERVICE_STARTED) {
      const before = await this.prisma.servicePhoto.count({ where: { serviceRequestId: bookingId, photoType: 'BEFORE' } });
      if (!before) throw new BadRequestException({ code: 'BEFORE_PHOTO_REQUIRED', message: 'Upload at least one before-work photograph.' });
    }
    if (to === ServiceRequestStatus.SERVICE_COMPLETED_BY_EMPLOYEE) {
      const after = await this.prisma.servicePhoto.count({ where: { serviceRequestId: bookingId, photoType: 'AFTER' } });
      if (!after) throw new BadRequestException({ code: 'AFTER_PHOTO_REQUIRED', message: 'Upload at least one after-work photograph.' });
    }
  }

  private async requireEmployee(principal: AuthPrincipal) {
    if (principal.actorType !== ActorType.SYSTEM_USER) throw new ForbiddenException();
    const employee = await this.prisma.employee.findFirst({
      where: { systemUserId: principal.subject, active: true },
    });
    if (!employee) throw new ForbiddenException({ code: 'EMPLOYEE_PROFILE_REQUIRED', message: 'An active employee profile is required.' });
    return employee;
  }

  private async requireActiveAssignment(principal: AuthPrincipal, bookingId: string) {
    const employee = await this.requireEmployee(principal);
    const assignment = await this.prisma.serviceRequestAssignment.findFirst({
      where: { serviceRequestId: bookingId, employeeId: employee.id, status: AssignmentStatus.ACTIVE },
    });
    if (!assignment) throw new ForbiddenException({ code: 'JOB_NOT_ASSIGNED', message: 'This job is not assigned to you.' });
    return assignment;
  }

  private json(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }

  private async employeeCodeForRegistration(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = `WHYX-P-${Date.now().toString(36).toUpperCase()}${attempt || ''}`;
      const exists = await this.prisma.employee.findUnique({ where: { employeeCode: code }, select: { id: true } });
      if (!exists) return code;
    }
    throw new ConflictException({
      code: 'EMPLOYEE_CODE_UNAVAILABLE',
      message: 'A unique employee code could not be generated. Try again.',
    });
  }

  private async notifyRegistrationAdmins(
    tx: Prisma.TransactionClient,
    employeeId: string,
    name: string,
    mobile: string,
  ): Promise<void> {
    const recipients = await tx.systemUser.findMany({
      where: {
        status: AccountStatus.ACTIVE,
        roles: {
          some: {
            role: {
              active: true,
              name: { in: [SystemRole.SUPER_ADMIN, SystemRole.ADMIN, SystemRole.MANAGER] },
            },
          },
        },
      },
      select: { id: true },
    });
    if (!recipients.length) return;
    await tx.notification.createMany({
      data: recipients.map((recipient) => ({
        recipientId: recipient.id,
        actorType: ActorType.SYSTEM_USER,
        event: 'EMPLOYEE_REGISTRATION_SUBMITTED',
        channel: NotificationChannel.IN_APP,
        title: 'New employee registration',
        body: `${name} (${mobile}) is waiting for workforce approval.`,
        payload: this.json({ employeeId, mobile }),
        status: NotificationStatus.QUEUED,
      })),
    });
  }
}
