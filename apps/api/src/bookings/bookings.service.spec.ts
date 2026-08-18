import { ActorType, AdditionalWorkStatus, Prisma, ServiceRequestStatus } from '../../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { BookingStateMachine } from './booking-state-machine';
import { BookingsService } from './bookings.service';

describe('BookingsService invoice snapshots', () => {
  it('adds approved additional-work lines and commercial amounts without changing base item snapshots', async () => {
    const baseItem = {
      id: 'booking-line-1',
      serviceRequestId: 'booking-1',
      catalogueServiceId: 'service-1',
      serviceName: 'Plumbing repair',
      serviceCode: 'PLUMBING_REPAIR',
      variantName: 'Standard visit',
      quantity: 1,
      unitPricePaise: 100_000,
      taxRateBps: 1_800,
      lineSubtotalPaise: 100_000,
      lineTaxPaise: 18_000,
      lineTotalPaise: 118_000,
      addons: [],
      createdAt: new Date('2026-08-14T08:00:00.000Z'),
      updatedAt: new Date('2026-08-14T08:00:00.000Z'),
    };
    const additionalItem = {
      id: 'additional-line-1',
      additionalWorkRequestId: 'additional-work-1',
      description: 'Replace damaged valve',
      quantity: 2,
      unitPricePaise: 30_000,
      taxRateBps: 1_800,
      lineTotalPaise: 70_800,
      createdAt: new Date('2026-08-14T09:00:00.000Z'),
      updatedAt: new Date('2026-08-14T09:00:00.000Z'),
    };
    const completedSnapshot = {
      id: 'booking-1',
      reference: 'WHYX-SR-2026-ABCDEF12',
      customer: {
        id: 'customer-1',
        name: 'Ananya Rao',
        mobile: '9000000000',
        email: null,
      },
      addressSnapshot: { line1: '12 Example Road', pincode: '570001' },
      subtotalPaise: 100_000,
      discountPaise: 5_000,
      taxPaise: 18_000,
      additionalWorkPaise: 70_800,
      grandTotalPaise: 183_800,
      amountPaidPaise: 113_000,
      items: [baseItem],
      additionalWork: [{
        id: 'additional-work-1',
        serviceRequestId: 'booking-1',
        proposedByUserId: 'employee-user-1',
        description: 'Unexpected valve damage',
        status: AdditionalWorkStatus.APPROVED,
        subtotalPaise: 60_000,
        taxPaise: 10_800,
        totalPaise: 70_800,
        photos: [],
        items: [additionalItem],
        createdAt: new Date('2026-08-14T09:00:00.000Z'),
        updatedAt: new Date('2026-08-14T09:05:00.000Z'),
      }],
    };
    const invoiceUpsert = jest.fn().mockResolvedValue({ id: 'invoice-1' });
    const findUniqueOrThrow = jest.fn()
      .mockResolvedValueOnce({ id: 'booking-1', status: ServiceRequestStatus.CUSTOMER_CONFIRMATION_PENDING })
      .mockResolvedValueOnce(completedSnapshot);
    const tx = {
      serviceRequest: {
        findUniqueOrThrow,
        update: jest.fn().mockResolvedValue({ id: 'booking-1', status: ServiceRequestStatus.COMPLETED }),
      },
      serviceRequestStatusHistory: { create: jest.fn().mockResolvedValue({ id: 'history-1' }) },
      invoice: { upsert: invoiceUpsert },
    };
    const stateMachine = { assertTransition: jest.fn() } as unknown as BookingStateMachine;
    const service = new BookingsService({} as PrismaService, stateMachine);

    await service.transitionWithClient(
      tx as unknown as Prisma.TransactionClient,
      'booking-1',
      ServiceRequestStatus.COMPLETED,
      ActorType.CUSTOMER,
      'customer-1',
      'Customer confirmed completion',
    );

    expect(findUniqueOrThrow).toHaveBeenNthCalledWith(2, {
      where: { id: 'booking-1' },
      include: expect.objectContaining({
        additionalWork: expect.objectContaining({
          where: { status: AdditionalWorkStatus.APPROVED },
        }),
      }),
    });
    expect(invoiceUpsert).toHaveBeenCalledWith({
      where: { serviceRequestId: 'booking-1' },
      update: {
        amountPaidPaise: 113_000,
        outstandingPaise: 70_800,
        status: 'PARTIALLY_PAID',
      },
      create: expect.objectContaining({
        invoiceNumber: 'WHYX-INV-2026-ABCDEF12',
        subtotalPaise: 160_000,
        discountPaise: 5_000,
        taxPaise: 28_800,
        totalPaise: 183_800,
        amountPaidPaise: 113_000,
        outstandingPaise: 70_800,
        status: 'PARTIALLY_PAID',
        lineItems: [
          expect.objectContaining({
            id: 'booking-line-1',
            source: 'BOOKING_ITEM',
            serviceName: 'Plumbing repair',
            lineTotalPaise: 118_000,
          }),
          expect.objectContaining({
            id: 'additional-line-1',
            source: 'ADDITIONAL_WORK',
            additionalWorkRequestId: 'additional-work-1',
            additionalWorkDescription: 'Unexpected valve damage',
            description: 'Replace damaged valve',
            lineSubtotalPaise: 60_000,
            lineTaxPaise: 10_800,
            lineTotalPaise: 70_800,
          }),
        ],
      }),
    });
    expect(baseItem).not.toHaveProperty('source');
    expect(additionalItem).not.toHaveProperty('lineSubtotalPaise');
  });
});
