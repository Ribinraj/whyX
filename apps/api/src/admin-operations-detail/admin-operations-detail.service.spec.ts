import { ForbiddenException } from '@nestjs/common';
import {
  ActorType,
  MediaClaimType,
  PaymentStatus,
  ServiceRequestStatus,
  SystemRole,
} from '../../generated/prisma';
import { BookingsService } from '../bookings/bookings.service';
import { AuthPrincipal } from '../common/types/auth-principal';
import { PrismaService } from '../prisma/prisma.service';
import { AdminOperationsDetailService } from './admin-operations-detail.service';

const manager: AuthPrincipal = {
  subject: 'manager-1',
  actorType: ActorType.SYSTEM_USER,
  mobile: '9000000001',
  roles: [SystemRole.MANAGER],
};
const accounts: AuthPrincipal = {
  ...manager,
  subject: 'accounts-1',
  roles: [SystemRole.ACCOUNTS],
};

function baseBooking() {
  return {
    id: 'booking-1',
    reference: 'WHYX-SR-1',
    idempotencyKey: 'internal-checkout-key',
    customerId: 'customer-1',
    pincodeId: 'pincode-1',
    quoteRequestId: null,
    quotationId: null,
    source: 'CART',
    status: ServiceRequestStatus.WORK_IN_PROGRESS,
    addressSnapshot: { locality: 'Gokulam' },
    scheduledStart: new Date('2026-08-14T04:30:00.000Z'),
    scheduledEnd: new Date('2026-08-14T06:30:00.000Z'),
    timezone: 'Asia/Kolkata',
    subtotalPaise: 100_000,
    discountPaise: 0,
    taxPaise: 18_000,
    additionalWorkPaise: 0,
    grandTotalPaise: 118_000,
    amountPaidPaise: 118_000,
    currency: 'INR',
    cancellationReason: null,
    customerClosedAt: null,
    createdAt: new Date('2026-08-13T10:00:00.000Z'),
    updatedAt: new Date('2026-08-13T10:00:00.000Z'),
    customer: { id: 'customer-1', name: 'Asha', mobile: '9000000000', email: null, mobileVerified: true, status: 'ACTIVE' },
    pincode: { id: 'pincode-1', code: '570002', locality: 'Gokulam' },
    quoteRequest: null,
    quotation: null,
    items: [],
    assignments: [],
    statusHistory: [{ id: 'history-1', actorType: ActorType.SYSTEM_USER, actorId: 'manager-1', fromStatus: 'SERVICE_STARTED', toStatus: 'WORK_IN_PROGRESS', reason: null, metadata: null, createdAt: new Date() }],
    photos: [{ id: 'photo-1', storageKey: 'service-before/2026/08/photo.jpg', photoType: 'BEFORE', caption: null, latitude: null, longitude: null, uploaderType: ActorType.SYSTEM_USER, uploaderId: 'employee-1', capturedAt: new Date(), createdAt: new Date(), updatedAt: new Date() }],
    notes: [],
    additionalWork: [],
    payments: [{
      id: 'payment-1', reference: 'PAY-1', serviceRequestId: 'booking-1', customerId: 'customer-1', amountPaise: 118_000, currency: 'INR', provider: 'development', providerTransactionId: null, method: 'UPI', status: PaymentStatus.CAPTURED, reconciliationStatus: 'PENDING', providerMetadata: { secret: 'must-not-leak' }, createdAt: new Date(), updatedAt: new Date(),
      transactions: [{ id: 'transaction-1', idempotencyKey: 'internal-payment-key', metadata: { rawProviderPayload: true }, toStatus: PaymentStatus.CAPTURED, amountPaise: 118_000, createdAt: new Date() }],
      refunds: [],
    }],
    invoice: null,
    review: null,
  };
}

describe('AdminOperationsDetailService', () => {
  it('returns private service proofs only by opaque media id and strips provider payloads', async () => {
    const prisma = {
      serviceRequest: { findFirst: jest.fn().mockResolvedValue(baseBooking()) },
      systemUser: { findMany: jest.fn().mockResolvedValue([{ id: 'manager-1', name: 'Priya' }]) },
      customer: { findMany: jest.fn().mockResolvedValue([]) },
      mediaAsset: { findMany: jest.fn().mockResolvedValue([{
        id: 'asset-opaque-1',
        storageKey: 'service-before/2026/08/photo.jpg',
        mediaType: 'IMAGE',
        mimeType: 'image/jpeg',
        extension: 'jpg',
        sizeBytes: 2048,
        claimedByType: MediaClaimType.SERVICE_PHOTO,
        claimedById: 'photo-1',
        claimedAt: new Date(),
        createdAt: new Date(),
      }]) },
    } as unknown as PrismaService;
    const service = new AdminOperationsDetailService(prisma, {} as BookingsService);

    const result = await service.booking(manager, 'booking-1');
    const serialized = JSON.stringify(result);

    expect(result.photos[0]?.media).toMatchObject({
      id: 'asset-opaque-1',
      contentUrl: '/media/assets/asset-opaque-1/content',
    });
    expect(serialized).not.toContain('service-before/2026/08/photo.jpg');
    expect(serialized).not.toContain('must-not-leak');
    expect(serialized).not.toContain('rawProviderPayload');
    expect(serialized).not.toContain('internal-checkout-key');
    expect(serialized).not.toContain('internal-payment-key');
  });

  it('creates notes as internal records and audits without copying note text into the audit payload', async () => {
    const serviceNoteCreate = jest.fn().mockResolvedValue({
      id: 'note-1',
      actorType: ActorType.SYSTEM_USER,
      actorId: manager.subject,
      note: 'Call customer before dispatch.',
      visibleToCustomer: false,
      createdAt: new Date(),
    });
    const auditCreate = jest.fn();
    const tx = {
      serviceRequest: { findUnique: jest.fn().mockResolvedValue({ id: 'booking-1' }) },
      serviceNote: { create: serviceNoteCreate },
      auditLog: { create: auditCreate },
    };
    const prisma = {
      $transaction: jest.fn((operation: (client: typeof tx) => unknown) => operation(tx)),
      systemUser: { findMany: jest.fn().mockResolvedValue([{ id: manager.subject, name: 'Priya' }]) },
      customer: { findMany: jest.fn().mockResolvedValue([]) },
    } as unknown as PrismaService;
    const service = new AdminOperationsDetailService(prisma, {} as BookingsService);

    await service.addInternalNote(manager, 'booking-1', 'Call customer before dispatch.');

    expect(serviceNoteCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ visibleToCustomer: false }) });
    expect(auditCreate).toHaveBeenCalledWith({ data: expect.objectContaining({
      action: 'ADMIN_SERVICE_NOTE_CREATED',
      newValue: { noteId: 'note-1', visibleToCustomer: false },
    }) });
    expect(JSON.stringify(auditCreate.mock.calls)).not.toContain('Call customer before dispatch.');
  });

  it('delegates cancellation to the current booking transition service and records the override', async () => {
    const previous = { id: 'booking-1', status: ServiceRequestStatus.ASSIGNED, cancellationReason: null };
    const auditCreate = jest.fn();
    const prisma = {
      serviceRequest: { findUnique: jest.fn().mockResolvedValue(previous) },
      auditLog: { create: auditCreate },
    } as unknown as PrismaService;
    const bookings = {
      transition: jest.fn().mockResolvedValue({ ...previous, status: ServiceRequestStatus.CANCELLED, cancellationReason: 'Customer unavailable after repeated calls.' }),
    } as unknown as BookingsService;
    const service = new AdminOperationsDetailService(prisma, bookings);
    jest.spyOn(service, 'booking').mockResolvedValue({ id: 'booking-1', status: ServiceRequestStatus.CANCELLED } as never);

    await service.cancelBooking(manager, 'booking-1', 'Customer unavailable after repeated calls.');

    expect(bookings.transition).toHaveBeenCalledWith(
      manager,
      'booking-1',
      ServiceRequestStatus.CANCELLED,
      'Customer unavailable after repeated calls.',
    );
    expect(auditCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ action: 'ADMIN_BOOKING_CANCELLED' }) });
  });

  it('approves a customer review for public catalogue display and audits the moderator', async () => {
    const reviewUpdate = jest.fn().mockReturnValue({ kind: 'review-update' });
    const auditCreate = jest.fn().mockReturnValue({ kind: 'audit-create' });
    const prisma = {
      serviceRequest: {
        findFirst: jest.fn().mockResolvedValue({
          id: 'booking-1',
          review: { id: 'review-1', approved: false },
        }),
      },
      review: { update: reviewUpdate },
      auditLog: { create: auditCreate },
      $transaction: jest.fn().mockResolvedValue([]),
    } as unknown as PrismaService;
    const service = new AdminOperationsDetailService(prisma, {} as BookingsService);
    jest.spyOn(service, 'booking').mockResolvedValue({ id: 'booking-1', review: { approved: true } } as never);

    await expect(service.approveReview(manager, 'WHYX-SR-1')).resolves.toMatchObject({
      id: 'booking-1',
      review: { approved: true },
    });

    expect(reviewUpdate).toHaveBeenCalledWith({
      where: { id: 'review-1' },
      data: expect.objectContaining({
        approved: true,
        approvedByUserId: manager.subject,
      }),
    });
    expect(auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'ADMIN_REVIEW_APPROVED',
        entityType: 'Review',
        entityId: 'review-1',
      }),
    });
    expect(service.booking).toHaveBeenCalledWith(manager, 'booking-1');
  });

  it('keeps accounts users read-only for booking notes and cancellation', async () => {
    const service = new AdminOperationsDetailService({} as PrismaService, {} as BookingsService);
    await expect(service.addInternalNote(accounts, 'booking-1', 'Not allowed')).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.cancelBooking(accounts, 'booking-1', 'Not allowed for this role.')).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('returns finance detail without raw provider metadata and reports refunds honestly disabled', async () => {
    const payment = {
      id: 'payment-1', reference: 'PAY-1', serviceRequestId: 'booking-1', customerId: 'customer-1', amountPaise: 118_000, currency: 'INR', provider: 'razorpay', providerTransactionId: 'provider-1', method: 'UPI', status: PaymentStatus.CAPTURED, reconciliationStatus: 'MATCHED', createdAt: new Date(), updatedAt: new Date(),
      providerMetadata: { gatewaySecret: true, reconciliation: { settlementReference: 'SETTLEMENT-1', reconciledByUserId: 'accounts-1', reconciledAt: '2026-08-13T10:00:00.000Z' } },
      customer: { id: 'customer-1', name: 'Asha', mobile: '9000000000', email: null, status: 'ACTIVE' },
      serviceRequest: { id: 'booking-1', reference: 'WHYX-SR-1', status: 'COMPLETED', grandTotalPaise: 150_000, amountPaidPaise: 118_000, currency: 'INR', items: [], invoice: null },
      transactions: [{ id: 'transaction-1', metadata: { raw: true }, toStatus: 'CAPTURED', amountPaise: 118_000, createdAt: new Date() }],
      refunds: [],
    };
    const prisma = {
      payment: { findFirst: jest.fn().mockResolvedValue(payment) },
      systemUser: { findUnique: jest.fn().mockResolvedValue({ id: 'accounts-1', name: 'Nikhil' }) },
    } as unknown as PrismaService;
    const service = new AdminOperationsDetailService(prisma, {} as BookingsService);

    const result = await service.payment(accounts, 'PAY-1');
    expect(result.outstandingPaise).toBe(32_000);
    expect(result.refundCapability.enabled).toBe(false);
    expect(result.reconciliation).toMatchObject({ settlementReference: 'SETTLEMENT-1', reconciledBy: { name: 'Nikhil' } });
    expect(JSON.stringify(result)).not.toContain('gatewaySecret');
    expect(JSON.stringify(result)).not.toContain('"raw":true');
  });
});
