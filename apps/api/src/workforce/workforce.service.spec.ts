import { ConflictException, ForbiddenException } from '@nestjs/common';
import {
  AccountStatus,
  ActorType,
  AdditionalWorkStatus,
  EmployeeApprovalStatus,
  EmploymentType,
  MediaPurpose,
  NotificationChannel,
  PhotoType,
} from '../../generated/prisma';
import { AuthPrincipal } from '../common/types/auth-principal';
import { BookingsService } from '../bookings/bookings.service';
import { PrismaService } from '../prisma/prisma.service';
import { WorkforceService } from './workforce.service';

describe('WorkforceService media evidence', () => {
  const principal: AuthPrincipal = {
    subject: 'employee-user-1',
    actorType: ActorType.SYSTEM_USER,
    mobile: '9000000000',
    roles: [],
  };

  function harness(options: { asset?: Record<string, unknown> | null; claimCount?: number } = {}) {
    const committedPhotos: unknown[] = [];
    let stagedPhotos: unknown[] = [];
    const mediaAssetFindUnique = jest.fn().mockResolvedValue(
      options.asset === undefined
        ? {
            id: 'asset-1',
            storageKey: 'service-before/2026/08/photo.jpg',
            purpose: MediaPurpose.SERVICE_BEFORE,
            uploaderType: ActorType.SYSTEM_USER,
            uploaderId: principal.subject,
            claimedAt: null,
          }
        : options.asset,
    );
    const mediaAssetUpdateMany = jest.fn().mockResolvedValue({ count: options.claimCount ?? 1 });
    const servicePhotoCreate = jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
      const photo = { id: 'photo-1', ...data };
      stagedPhotos.push(photo);
      return photo;
    });
    const tx = {
      mediaAsset: { findUnique: mediaAssetFindUnique, updateMany: mediaAssetUpdateMany },
      servicePhoto: { create: servicePhotoCreate },
    };
    const transaction = jest.fn(async (operation: (client: typeof tx) => Promise<unknown>) => {
      stagedPhotos = [];
      try {
        const result = await operation(tx);
        committedPhotos.push(...stagedPhotos);
        return result;
      } catch (error) {
        stagedPhotos = [];
        throw error;
      }
    });
    const prisma = {
      employee: { findFirst: jest.fn().mockResolvedValue({ id: 'employee-1' }) },
      serviceRequestAssignment: { findFirst: jest.fn().mockResolvedValue({ id: 'assignment-1' }) },
      $transaction: transaction,
    } as unknown as PrismaService;
    return {
      service: new WorkforceService(prisma, {} as BookingsService),
      committedPhotos,
      mediaAssetUpdateMany,
      servicePhotoCreate,
    };
  }

  it('claims matching employee before-evidence in the same transaction', async () => {
    const { service, committedPhotos, mediaAssetUpdateMany } = harness();

    await service.addPhoto(principal, 'booking-1', {
      photoType: PhotoType.BEFORE,
      storageKey: 'service-before/2026/08/photo.jpg',
    });

    expect(committedPhotos).toHaveLength(1);
    expect(mediaAssetUpdateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        uploaderType: ActorType.SYSTEM_USER,
        uploaderId: principal.subject,
        purpose: MediaPurpose.SERVICE_BEFORE,
        claimedAt: null,
      }),
      data: expect.objectContaining({ claimedById: 'photo-1', claimedAt: expect.any(Date) }),
    });
  });

  it('rejects a key uploaded by a different employee before creating evidence', async () => {
    const { service, servicePhotoCreate } = harness({
      asset: {
        id: 'asset-1',
        storageKey: 'service-before/2026/08/photo.jpg',
        purpose: MediaPurpose.SERVICE_BEFORE,
        uploaderType: ActorType.SYSTEM_USER,
        uploaderId: 'employee-user-2',
        claimedAt: null,
      },
    });

    await expect(
      service.addPhoto(principal, 'booking-1', {
        photoType: PhotoType.BEFORE,
        storageKey: 'service-before/2026/08/photo.jpg',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(servicePhotoCreate).not.toHaveBeenCalled();
  });

  it('rolls back the photo when a concurrent claim wins the conditional update', async () => {
    const { service, committedPhotos, servicePhotoCreate } = harness({ claimCount: 0 });

    await expect(
      service.addPhoto(principal, 'booking-1', {
        photoType: PhotoType.BEFORE,
        storageKey: 'service-before/2026/08/photo.jpg',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(servicePhotoCreate).toHaveBeenCalledTimes(1);
    expect(committedPhotos).toEqual([]);
  });
});

describe('WorkforceService employee discovery', () => {
  it('treats a city-assigned employee as eligible for every active pincode in that city', async () => {
    const count = jest.fn().mockResolvedValue(1);
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = {
      employee: { count, findMany },
      $transaction: jest.fn(async (operations: Array<Promise<unknown>>) => Promise.all(operations)),
    } as unknown as PrismaService;
    const service = new WorkforceService(prisma, {} as BookingsService);

    await service.listEmployees({
      pincode: '570012',
      page: 1,
      pageSize: 20,
      sortDirection: 'asc',
    });

    const expectedWhere = expect.objectContaining({
      active: true,
      AND: [
        {
          OR: [
            { pincode: { code: '570012' } },
            { city: { pincodes: { some: { code: '570012', active: true } } } },
          ],
        },
      ],
    });
    expect(count).toHaveBeenCalledWith({ where: expectedWhere });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expectedWhere }));
  });

  it('combines location, every required service, and text search without overwriting filters', async () => {
    const count = jest.fn().mockResolvedValue(0);
    const findMany = jest.fn().mockResolvedValue([]);
    const prisma = {
      employee: { count, findMany },
      $transaction: jest.fn(async (operations: Array<Promise<unknown>>) => Promise.all(operations)),
    } as unknown as PrismaService;
    const service = new WorkforceService(prisma, {} as BookingsService);

    await service.listEmployees({
      pincode: '570012',
      serviceIds: ['service-1', 'service-2', 'service-1'],
      search: 'Ravi',
      page: 1,
      pageSize: 20,
      sortDirection: 'asc',
    });

    expect(count).toHaveBeenCalledWith({
      where: expect.objectContaining({
        AND: [
          {
            OR: [
              { pincode: { code: '570012' } },
              { city: { pincodes: { some: { code: '570012', active: true } } } },
            ],
          },
          { services: { some: { serviceId: 'service-1' } } },
          { services: { some: { serviceId: 'service-2' } } },
          {
            OR: [
              { employeeCode: { contains: 'Ravi' } },
              { systemUser: { name: { contains: 'Ravi' } } },
              { systemUser: { mobile: { contains: 'Ravi' } } },
            ],
          },
        ],
      }),
    });
  });
});

describe('WorkforceService employee registration approvals', () => {
  const admin: AuthPrincipal = {
    subject: 'admin-user-1',
    actorType: ActorType.SYSTEM_USER,
    mobile: '7756873424',
    roles: [],
  };

  it('creates self-registrations as inactive pending employees and notifies admins', async () => {
    const notificationCreateMany = jest.fn().mockResolvedValue({ count: 1 });
    const tx = {
      systemUser: {
        create: jest.fn().mockResolvedValue({ id: 'employee-user-1', name: 'Ravi Kumar', mobile: '9876543210' }),
        findMany: jest.fn().mockResolvedValue([{ id: 'admin-user-1' }]),
      },
      employee: {
        create: jest.fn().mockResolvedValue({
          id: 'employee-1',
          employeeCode: 'WHYX-P-1',
          approvalStatus: EmployeeApprovalStatus.PENDING,
          approvalRequestedAt: new Date('2026-08-20T06:00:00.000Z'),
        }),
      },
      notification: { createMany: notificationCreateMany },
    };
    const prisma = {
      systemUser: { findUnique: jest.fn().mockResolvedValue(null) },
      employee: { findUnique: jest.fn().mockResolvedValue(null) },
      role: { findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 'role-employee' }) },
      $transaction: jest.fn(async (operation: (client: typeof tx) => Promise<unknown>) => operation(tx)),
    } as unknown as PrismaService;
    const service = new WorkforceService(prisma, {} as BookingsService);

    await service.registerEmployee({
      name: 'Ravi Kumar',
      mobile: '9876543210',
      serviceIds: ['service-1'],
    });

    expect(tx.systemUser.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: AccountStatus.INACTIVE }),
    }));
    expect(tx.employee.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        active: false,
        available: false,
        employmentType: EmploymentType.IN_HOUSE,
        approvalStatus: EmployeeApprovalStatus.PENDING,
      }),
    }));
    expect(notificationCreateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: [expect.objectContaining({
        recipientId: 'admin-user-1',
        event: 'EMPLOYEE_REGISTRATION_SUBMITTED',
        channel: NotificationChannel.IN_APP,
      })],
    }));
  });

  it('approves pending registrations by activating the account and recording an audit event', async () => {
    const employee = {
      id: 'employee-1',
      systemUserId: 'employee-user-1',
      approvalStatus: EmployeeApprovalStatus.PENDING,
      systemUser: { id: 'employee-user-1' },
    };
    const prisma = {
      employee: {
        findFirst: jest.fn()
          .mockResolvedValueOnce(employee)
          .mockResolvedValueOnce(null),
        update: jest.fn().mockResolvedValue({ ...employee, approvalStatus: EmployeeApprovalStatus.APPROVED }),
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      systemUser: { update: jest.fn().mockResolvedValue({ id: 'employee-user-1' }) },
      auditLog: { create: jest.fn().mockResolvedValue({ id: 'audit-1' }) },
      $transaction: jest.fn(async (input: unknown) => {
        if (Array.isArray(input)) {
          return Promise.all(input);
        }
        return input;
      }),
    } as unknown as PrismaService;
    const service = new WorkforceService(prisma, {} as BookingsService);

    await service.approveRegistration(admin, 'employee-1', {
      employeeCode: 'whyx-e-0099',
      note: 'Documents verified.',
    });

    expect(prisma.systemUser.update).toHaveBeenCalledWith({
      where: { id: 'employee-user-1' },
      data: { status: AccountStatus.ACTIVE },
    });
    expect(prisma.employee.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'employee-1' },
      data: expect.objectContaining({
        employeeCode: 'WHYX-E-0099',
        active: true,
        available: true,
        approvalStatus: EmployeeApprovalStatus.APPROVED,
        approvedByUserId: admin.subject,
      }),
    }));
    expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ action: 'EMPLOYEE_REGISTRATION_APPROVED' }),
    }));
  });
});

describe('WorkforceService additional-work decisions', () => {
  const customer: AuthPrincipal = {
    subject: 'customer-1',
    actorType: ActorType.CUSTOMER,
    mobile: '9000000000',
    roles: [],
  };

  function harness(options: {
    status?: AdditionalWorkStatus;
    decisionCount?: number;
    ownsBooking?: boolean;
    proposalExists?: boolean;
  } = {}) {
    const status = options.status ?? AdditionalWorkStatus.PROPOSED;
    const proposal = {
      id: 'additional-work-1',
      serviceRequestId: 'booking-1',
      proposedByUserId: 'employee-user-1',
      description: 'Replace damaged valve',
      status,
      subtotalPaise: 50_000,
      taxPaise: 9_000,
      totalPaise: 59_000,
      photos: [],
      items: [{ id: 'line-1', description: 'Valve', quantity: 1, unitPricePaise: 50_000 }],
      approvals: status === AdditionalWorkStatus.PROPOSED
        ? []
        : [{ id: 'approval-1', approved: status === AdditionalWorkStatus.APPROVED }],
    };
    const queryRaw = jest.fn()
      .mockResolvedValueOnce(options.ownsBooking === false ? [] : [{ id: 'booking-1' }])
      .mockResolvedValueOnce(options.proposalExists === false ? [] : [{ id: 'additional-work-1' }]);
    const tx = {
      $queryRaw: queryRaw,
      additionalWorkRequest: {
        findUnique: jest.fn().mockResolvedValue(proposal),
        updateMany: jest.fn().mockResolvedValue({ count: options.decisionCount ?? 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          ...proposal,
          status: AdditionalWorkStatus.APPROVED,
          approvals: [{ id: 'approval-1', approved: true }],
        }),
      },
      additionalWorkApproval: { create: jest.fn().mockResolvedValue({ id: 'approval-1' }) },
      serviceRequest: { update: jest.fn().mockResolvedValue({ id: 'booking-1' }) },
    };
    const prisma = {
      $transaction: jest.fn((operation: (client: typeof tx) => Promise<unknown>) => operation(tx)),
    } as unknown as PrismaService;
    const bookings = {
      transitionWithClient: jest.fn().mockResolvedValue({ id: 'booking-1' }),
    } as unknown as BookingsService;
    return { bookings, proposal, queryRaw, service: new WorkforceService(prisma, bookings), tx };
  }

  it('locks ownership and proposal rows before atomically approving and incrementing totals once', async () => {
    const { bookings, service, tx } = harness();

    await expect(service.decideAdditionalWork(
      customer,
      'booking-1',
      'additional-work-1',
      { approved: true, reason: 'Proceed' },
    )).resolves.toMatchObject({ status: AdditionalWorkStatus.APPROVED });

    expect(tx.$queryRaw).toHaveBeenCalledTimes(2);
    expect(tx.$queryRaw.mock.invocationCallOrder[1]).toBeLessThan(
      tx.additionalWorkRequest.findUnique.mock.invocationCallOrder[0],
    );
    expect(tx.additionalWorkRequest.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'additional-work-1',
        serviceRequestId: 'booking-1',
        status: AdditionalWorkStatus.PROPOSED,
      },
      data: { status: AdditionalWorkStatus.APPROVED },
    });
    expect(tx.serviceRequest.update).toHaveBeenCalledTimes(1);
    expect(tx.serviceRequest.update).toHaveBeenCalledWith({
      where: { id: 'booking-1' },
      data: {
        additionalWorkPaise: { increment: 59_000 },
        grandTotalPaise: { increment: 59_000 },
      },
    });
    expect(tx.additionalWorkApproval.create).toHaveBeenCalledTimes(1);
    expect(bookings.transitionWithClient).toHaveBeenCalledTimes(1);
  });

  it.each([
    [AdditionalWorkStatus.APPROVED, true],
    [AdditionalWorkStatus.REJECTED, false],
  ])('replays an identical %s decision without another approval, transition, or total mutation', async (status, approved) => {
    const { bookings, proposal, service, tx } = harness({ status });

    await expect(service.decideAdditionalWork(
      customer,
      'booking-1',
      'additional-work-1',
      { approved },
    )).resolves.toEqual(proposal);

    expect(tx.additionalWorkRequest.updateMany).not.toHaveBeenCalled();
    expect(tx.additionalWorkApproval.create).not.toHaveBeenCalled();
    expect(tx.serviceRequest.update).not.toHaveBeenCalled();
    expect(bookings.transitionWithClient).not.toHaveBeenCalled();
  });

  it.each([
    [AdditionalWorkStatus.APPROVED, false],
    [AdditionalWorkStatus.REJECTED, true],
  ])('denies a conflicting decision after the row-lock winner committed %s', async (status, approved) => {
    const { bookings, service, tx } = harness({ status });

    await expect(service.decideAdditionalWork(
      customer,
      'booking-1',
      'additional-work-1',
      { approved },
    )).rejects.toMatchObject({ response: { code: 'ADDITIONAL_WORK_ALREADY_DECIDED' } });

    expect(tx.additionalWorkApproval.create).not.toHaveBeenCalled();
    expect(tx.serviceRequest.update).not.toHaveBeenCalled();
    expect(bookings.transitionWithClient).not.toHaveBeenCalled();
  });

  it('denies the write when the conditional proposed-state claim loses a concurrent race', async () => {
    const { bookings, service, tx } = harness({ decisionCount: 0 });

    await expect(service.decideAdditionalWork(
      customer,
      'booking-1',
      'additional-work-1',
      { approved: true },
    )).rejects.toMatchObject({ response: { code: 'ADDITIONAL_WORK_DECISION_CONFLICT' } });

    expect(tx.additionalWorkApproval.create).not.toHaveBeenCalled();
    expect(tx.serviceRequest.update).not.toHaveBeenCalled();
    expect(bookings.transitionWithClient).not.toHaveBeenCalled();
  });

  it('does not reveal or lock a proposal when the customer does not own the booking', async () => {
    const { queryRaw, service, tx } = harness({ ownsBooking: false });

    await expect(service.decideAdditionalWork(
      customer,
      'booking-1',
      'additional-work-1',
      { approved: true },
    )).rejects.toMatchObject({ response: { code: 'BOOKING_NOT_FOUND' } });

    expect(queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.additionalWorkRequest.findUnique).not.toHaveBeenCalled();
  });
});
